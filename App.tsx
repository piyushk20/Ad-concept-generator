import React, { useState, useCallback } from 'react';
import { AdConcept, ConceptIdea, HooksAndCtas, ImageGenPrompt, VideoScript } from './types';
import { generateCreativeDirections, generateConceptIdeas, generateFullConcepts, generateHooksAndCtas, generateImagePrompts, generateVideoScripts } from './services/geminiService';
import Header from './components/Header';
import ImageUploader from './components/ImageUploader';
import AdConceptCard from './components/AdConceptCard';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorMessage from './components/ErrorMessage';
import ConceptIdeaSelector from './components/ConceptIdeaSelector';
import CreativeDirectionSelector from './components/CreativeDirectionSelector';
import HooksAndCtaDisplay from './components/HooksAndCtaDisplay';
import ConceptEditor from './components/ConceptEditor';
import { fileToGenerativePart } from './utils/fileUtils';
import AdvertTypeSelector from './components/AdvertTypeSelector';
import ImageGenPromptDisplay from './components/ImageGenPromptDisplay';
import VideoScriptDisplay from './components/VideoScriptDisplay';

type Stage = 
  'initial' | 
  'imageUploaded' |
  'advertTypeSelected' |
  'generatingDirections' |
  'directionsGenerated' |
  'generatingIdeas' | 
  'ideasGenerated' | 
  'generatingFullConcepts' | 
  'reviewingConcepts' |
  'generatingFinalOutputs' |
  'finalOutputsGenerated';

const App: React.FC = () => {
  const [stage, setStage] = useState<Stage>('initial');
  
  // Inputs
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [advertType, setAdvertType] = useState<'still' | 'video' | null>(null);
  const [ctaTarget, setCtaTarget] = useState<string>('');
  const [brandGuidelines, setBrandGuidelines] = useState<string>('');
  const [userConcept, setUserConcept] = useState<string>('');
  
  // AI-Generated Content
  const [creativeDirections, setCreativeDirections] = useState<string[]>([]);
  const [selectedDirection, setSelectedDirection] = useState<string>('');
  const [conceptIdeas, setConceptIdeas] = useState<ConceptIdea[]>([]);
  const [adConcepts, setAdConcepts] = useState<AdConcept[]>([]);
  const [editableConcepts, setEditableConcepts] = useState<AdConcept[]>([]);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [hooksAndCtas, setHooksAndCtas] = useState<HooksAndCtas | null>(null);
  const [imageGenPrompts, setImageGenPrompts] = useState<ImageGenPrompt[] | null>(null);
  const [videoScripts, setVideoScripts] = useState<VideoScript[] | null>(null);
  
  const [error, setError] = useState<string | null>(null);

  const resetWorkflow = (keepImage: boolean = false) => {
    setStage(keepImage ? 'imageUploaded' : 'initial');
    if (!keepImage) {
        setImageFile(null);
        setImageUrl(null);
    }
    setError(null);
    setAdvertType(null);
    setCreativeDirections([]);
    setSelectedDirection('');
    setConceptIdeas([]);
    setAdConcepts([]);
    setEditableConcepts([]);
    setReviewIndex(0);
    setHooksAndCtas(null);
    setImageGenPrompts(null);
    setVideoScripts(null);
  };

  const handleImageUpload = (file: File) => {
    setImageFile(file);
    setImageUrl(URL.createObjectURL(file));
    resetWorkflow(true);
    setStage('imageUploaded');
  };

  const handleAdvertTypeSelect = (type: 'still' | 'video') => {
    setAdvertType(type);
    setStage('advertTypeSelected');
  };

  const handleGenerateDirections = useCallback(async () => {
    if (!imageFile || !advertType) return;
    setStage('generatingDirections');
    setError(null);
    try {
      const imagePart = await fileToGenerativePart(imageFile);
      const directions = await generateCreativeDirections(imagePart, advertType);
      setCreativeDirections(directions);
      setStage('directionsGenerated');
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? `An error occurred: ${err.message}` : 'An unknown error occurred.');
      setStage('advertTypeSelected');
    }
  }, [imageFile, advertType]);

  const handleGenerateIdeas = useCallback(async () => {
    if (!imageFile || !ctaTarget || !selectedDirection || !advertType) {
      setError('Please ensure an image, advert type, creative direction, and CTA target are set.');
      return;
    }
    setStage('generatingIdeas');
    setError(null);
    setConceptIdeas([]);
    try {
      const imagePart = await fileToGenerativePart(imageFile);
      const ideas = await generateConceptIdeas(imagePart, ctaTarget, brandGuidelines, userConcept, selectedDirection, advertType);
      
      if (ideas && ideas.length > 0) {
        setConceptIdeas(ideas);
        setStage('ideasGenerated');
      } else {
        setError("The AI couldn't generate any ideas for this combination. Please try adjusting your inputs.");
        setStage('directionsGenerated');
      }
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? `An error occurred: ${err.message}` : 'An unknown error occurred.');
      setStage('directionsGenerated');
    }
  }, [imageFile, ctaTarget, brandGuidelines, userConcept, selectedDirection, advertType]);

  const handleGenerateFullConcepts = useCallback(async (selectedIdeas: ConceptIdea[]) => {
    if (!imageFile || !ctaTarget || !advertType || selectedIdeas.length !== 2) {
        setError("Something went wrong. Please start over.");
        return;
    }
    setStage('generatingFullConcepts');
    setError(null);
    setAdConcepts([]);
    try {
        const imagePart = await fileToGenerativePart(imageFile);
        const concepts = await generateFullConcepts(imagePart, ctaTarget, brandGuidelines, userConcept, selectedIdeas, advertType);
        setAdConcepts(concepts);
        setEditableConcepts(JSON.parse(JSON.stringify(concepts))); // Deep copy for editing
        setReviewIndex(0);
        setStage('reviewingConcepts');
    } catch (err) {
        console.error(err);
        setError(err instanceof Error ? `An error occurred: ${err.message}` : 'An unknown error occurred.');
        setStage('ideasGenerated');
    }
  }, [imageFile, ctaTarget, brandGuidelines, userConcept, advertType]);

  const handleConceptEdit = useCallback((field: string, value: string) => {
    setEditableConcepts(prev => {
        const newConcepts = JSON.parse(JSON.stringify(prev));
        const conceptToEdit = newConcepts[reviewIndex];
        
        const fields = field.split('.');
        let currentLevel: any = conceptToEdit;
        for (let i = 0; i < fields.length - 1; i++) {
            if (currentLevel[fields[i]] === undefined) {
                currentLevel[fields[i]] = {};
            }
            currentLevel = currentLevel[fields[i]];
        }
        currentLevel[fields[fields.length - 1]] = value;

        return newConcepts;
    });
  }, [reviewIndex]);

  const handleFinalizeAndGenerateOutputs = useCallback(async () => {
    if (!imageFile || !advertType || editableConcepts.length === 0) return;
    setAdConcepts(editableConcepts); // Lock in the edits
    setStage('generatingFinalOutputs');
    setError(null);
    try {
      const imagePart = await fileToGenerativePart(imageFile);
      // Generate hooks and CTAs
      const hooksResult = await generateHooksAndCtas(imagePart, editableConcepts);
      setHooksAndCtas(hooksResult);

      // Generate final prompt/script based on advert type
      if (advertType === 'still') {
        const prompts = await generateImagePrompts(imagePart, editableConcepts);
        setImageGenPrompts(prompts);
      } else {
        const scripts = await generateVideoScripts(imagePart, editableConcepts);
        setVideoScripts(scripts);
      }
      setStage('finalOutputsGenerated');
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? `An error occurred: ${err.message}` : 'An unknown error occurred.');
      setStage('reviewingConcepts'); // Go back to editor on failure
    }
  }, [imageFile, editableConcepts, advertType]);

  const isInitialLoading = stage === 'generatingDirections' || stage === 'generatingIdeas';
  
  const conceptSelectorTitle = userConcept 
    ? "AI-Enhanced Concepts" 
    : "Choose Your Favorite Concepts";
  const conceptSelectorSubtitle = userConcept
    ? "We've enhanced your idea with trending, high-CTR strategies. Select your two favorite variations to build out."
    : "Select your two favorite high-level concepts to develop into full photoshoot plans.";

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans">
      <Header />
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="bg-gray-800 rounded-2xl shadow-2xl p-6 md:p-8 space-y-8">
            
            {stage === 'initial' && (
                <div className="text-center animate-fade-in">
                    <h2 className="text-2xl md:text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
                    Create High-Converting Ad Concepts
                    </h2>
                    <p className="text-gray-400 mt-2">
                    Start by uploading your product image.
                    </p>
                </div>
            )}
            
            <ImageUploader onImageUpload={handleImageUpload} imageUrl={imageUrl} />
            
            {stage === 'imageUploaded' && (
                <AdvertTypeSelector onSelect={handleAdvertTypeSelect} />
            )}

            {stage === 'advertTypeSelected' && (
                 <div className="text-center animate-fade-in">
                    <button onClick={handleGenerateDirections} className="bg-gradient-to-r from-blue-500 to-purple-600 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:from-blue-600 hover:to-purple-700 transition-all duration-300 transform hover:scale-105">
                        Suggest Creative Directions
                    </button>
                </div>
            )}


            {stage === 'generatingDirections' && <LoadingSpinner text="Analyzing Image..." />}

            {stage === 'directionsGenerated' && (
                <CreativeDirectionSelector
                    directions={creativeDirections}
                    onSelect={(direction) => setSelectedDirection(direction)}
                    selectedDirection={selectedDirection}
                />
            )}

            {selectedDirection && ['directionsGenerated', 'generatingIdeas'].includes(stage) && (
                 <div className="space-y-6 animate-fade-in">
                    <div>
                        <label htmlFor="cta" className="block text-sm font-medium text-gray-300 mb-2">
                            Website/URL/Contact for CTA <span className="text-red-500">*</span>
                        </label>
                        <input id="cta" type="text" value={ctaTarget} onChange={(e) => setCtaTarget(e.target.value)} placeholder="e.g., www.yourbrand.com" disabled={stage === 'generatingIdeas'} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-200 disabled:opacity-70 disabled:cursor-not-allowed" />
                    </div>
                    <div>
                        <label htmlFor="guidelines" className="block text-sm font-medium text-gray-300 mb-2">
                            Brand Guidelines (Optional)
                        </label>
                        <textarea id="guidelines" value={brandGuidelines} onChange={(e) => setBrandGuidelines(e.target.value)} rows={3} placeholder="Describe your brand's style, colors, tone, etc." disabled={stage === 'generatingIdeas'} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-200 disabled:opacity-70 disabled:cursor-not-allowed" />
                        <div className="mt-2 text-xs text-gray-400 space-y-1">
                            <p className="font-semibold">For example:</p>
                            <ul className="list-disc list-inside pl-2">
                                <li>"Playful & vibrant. Use bright colors like electric blue, fun and energetic tone."</li>
                                <li>"Luxury & minimalist. Monochrome palette, sophisticated and elegant tone."</li>
                                <li>"Eco-friendly & natural. Earthy tones (greens, browns), calm and authentic voice."</li>
                            </ul>
                        </div>
                    </div>
                    <div>
                        <label htmlFor="userConcept" className="block text-sm font-medium text-gray-300 mb-2">
                            Your Ad Concept Idea (Optional)
                        </label>
                        <textarea id="userConcept" value={userConcept} onChange={(e) => setUserConcept(e.target.value)} rows={3} placeholder="Have an idea? Describe it here and our AI will enhance it." disabled={stage === 'generatingIdeas'} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-200 disabled:opacity-70 disabled:cursor-not-allowed" />
                    </div>
                    <button onClick={handleGenerateIdeas} disabled={isInitialLoading || !ctaTarget} className="w-full flex justify-center items-center bg-gradient-to-r from-blue-500 to-purple-600 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:from-blue-600 hover:to-purple-700 transition-all duration-300 ease-in-out transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none">
                        {stage === 'generatingIdeas' ? <LoadingSpinner text="Generating Ideas..." /> : 'Generate Concept Ideas'}
                    </button>
                 </div>
            )}
        </div>
        
        {error && <ErrorMessage message={error} />}

        {(stage === 'ideasGenerated' || stage === 'generatingFullConcepts') && (
            <div className="mt-8">
                <ConceptIdeaSelector 
                    ideas={conceptIdeas} 
                    onConfirm={handleGenerateFullConcepts}
                    isLoading={stage === 'generatingFullConcepts'}
                    title={conceptSelectorTitle}
                    subtitle={conceptSelectorSubtitle}
                />
            </div>
        )}
        
        {stage === 'reviewingConcepts' && editableConcepts.length > 0 && (
          <div className="mt-8 animate-fade-in">
            <div className="text-center mb-8">
                <h3 className="text-2xl font-bold text-white">Review & Refine Your Concepts</h3>
                <p className="text-gray-400 mt-1">Concept {reviewIndex + 1} of 2. Make any changes in the editor below.</p>
            </div>
            <div className="space-y-8">
                <AdConceptCard concept={editableConcepts[reviewIndex]} />
                <ConceptEditor concept={editableConcepts[reviewIndex]} onEdit={handleConceptEdit} />
            </div>
            <div className="flex justify-between items-center mt-8">
                <button 
                    onClick={() => setReviewIndex(0)} 
                    disabled={reviewIndex === 0}
                    className="bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-6 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Previous
                </button>
                <button 
                    onClick={() => setReviewIndex(1)} 
                    disabled={reviewIndex === 1}
                    className="bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-6 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Next
                </button>
            </div>
             <div className="mt-8 text-center">
                <button onClick={handleFinalizeAndGenerateOutputs} className="bg-gradient-to-r from-green-500 to-teal-600 text-white font-bold py-3 px-8 rounded-lg shadow-lg hover:from-green-600 hover:to-teal-700 transition-all duration-300 transform hover:scale-105">
                  Finalize & Generate All Outputs
                </button>
              </div>
          </div>
        )}

        {stage === 'generatingFinalOutputs' && (
            <div className="mt-8">
                <LoadingSpinner text="Generating All Final Outputs..." />
            </div>
        )}
        
        {stage === 'finalOutputsGenerated' && adConcepts.length > 0 && (
            <div className="mt-8 animate-fade-in">
                <div className="text-center mb-8">
                    <h3 className="text-2xl font-bold text-white">Your Final High-Impact Ad Package</h3>
                    <p className="text-gray-400 mt-1">Here are the complete, refined photoshoot plans and final assets.</p>
                </div>
                <div className="space-y-12">
                    <div className="space-y-8">
                        {adConcepts.map((concept, index) => (
                            <AdConceptCard key={index} concept={concept} />
                        ))}
                    </div>

                    {hooksAndCtas && (
                        <HooksAndCtaDisplay hooks={hooksAndCtas.hooks} ctas={hooksAndCtas.ctas} />
                    )}

                    {imageGenPrompts && (
                        <ImageGenPromptDisplay prompts={imageGenPrompts} />
                    )}

                    {videoScripts && (
                        <VideoScriptDisplay scripts={videoScripts} />
                    )}
                </div>

                <div className="mt-10 text-center">
                    <button
                        onClick={() => resetWorkflow(false)}
                        className="bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-6 rounded-lg transition-colors duration-200"
                    >
                        Start Over
                    </button>
                </div>
            </div>
        )}
      </main>
    </div>
  );
};

export default App;
