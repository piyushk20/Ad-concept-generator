import { GoogleGenAI, Type } from "@google/genai";
import { AdConcept, ConceptIdea, GenerativePart, HooksAndCtas, ImageGenPrompt, VideoScript } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

// Step 1: Generate high-level creative directions based on the image.
export const generateCreativeDirections = async (
    imagePart: GenerativePart,
    advertType: 'still' | 'video'
): Promise<string[]> => {
    const format = advertType === 'still' ? 'still image' : 'short 8-10 second video';
    const prompt = `Analyze the provided product image. Based on the product's appearance, potential use case, and target audience, suggest 3-4 distinct, high-level creative directions for a ${format} ad campaign. These should be short, descriptive phrases. For example: "Minimalist & Clean", "Bold & Dynamic", "Earthy & Natural", "Luxury & Aspirational".`;
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [ { text: prompt }, imagePart] },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
            },
        }
    });

    try {
        return JSON.parse(response.text.trim());
    } catch (e) {
        console.error("Failed to parse JSON for creative directions:", response.text);
        throw new Error("The AI returned an invalid response for creative directions.");
    }
};

// Step 2: Generate high-level, trending concept ideas for the user to choose from.
export const generateConceptIdeas = async (
    imagePart: GenerativePart,
    ctaTarget: string,
    brandGuidelines: string,
    userConcept: string,
    creativeDirection: string,
    advertType: 'still' | 'video'
): Promise<ConceptIdea[]> => {
    const format = advertType === 'still' ? 'still image' : 'short 8-10 second video';
    let prompt: string;
    const coreInstruction = `Your task is to generate 5 distinct, highly trending, and attention-grabbing ad concept IDEAS for a ${format}, all aligned with the chosen creative direction: "${creativeDirection}". These should be high-level summaries, not full plans. Focus on what's current, viral, and proven to have a high CTR for this product category within the specified creative direction.`;

    if (userConcept) {
        prompt = `You are a world-class AI creative director specializing in enhancing raw ideas into high-performing campaigns. A user has provided an image, their initial ad concept, a chosen format (${format}), and a creative direction.
        Your task is to act as a creative partner. Take the user's core idea and elevate it by blending it with 5 distinct, highly trending, and proven high-CTR (Click-Through Rate) strategies relevant to the product type, chosen format, and creative direction. The goal is not to replace their idea, but to show them five professional, enhanced variations of it.

        ${coreInstruction}

        USER INPUTS:
        - Creative Direction: "${creativeDirection}"
        - User's Raw Ad Concept to Enhance: "${userConcept}"
        - Brand Guidelines to consider: "${brandGuidelines || 'N/A'}"`;
    } else {
        prompt = `You are a world-class AI creative director. A user has provided an image, brand guidelines, a chosen format (${format}), and has chosen a creative direction.
        ${coreInstruction}

        USER INPUTS:
        - Creative Direction: "${creativeDirection}"
        - Brand Guidelines: "${brandGuidelines || 'N/A'}"`;
    }

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [ { text: prompt }, imagePart] },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        title: { type: Type.STRING, description: 'A short, catchy, and descriptive title for the concept idea.' },
                        summary: { type: Type.STRING, description: `A one or two-sentence summary explaining the core of the highly trending, attention-grabbing ad concept for a ${format}.` }
                    },
                    required: ['title', 'summary']
                }
            },
        }
    });

    try {
        return JSON.parse(response.text.trim());
    } catch (e) {
        console.error("Failed to parse JSON for ideas:", response.text);
        throw new Error("The AI returned an invalid response for concept ideas.");
    }
};

// Step 3: Generate full, detailed concepts based on the user's selection.
export const generateFullConcepts = async (
    imagePart: GenerativePart,
    ctaTarget: string,
    brandGuidelines: string,
    userConcept: string,
    selectedIdeas: ConceptIdea[],
    advertType: 'still' | 'video'
): Promise<AdConcept[]> => {
    const isVideo = advertType === 'video';
    const format = isVideo ? 'short 8-10 second video' : 'still image';

    const prompt = `You are a world-class AI producer for a high-end creative agency. Your task is to take two user-selected ad concept ideas and flesh them out into complete, professional, agency-grade plans for a ${format}. The final output must be extremely detailed, actionable, and optimized for high CTR.

    INITIAL USER INPUTS:
    - Target Format: ${format}
    - Website/URL/Contact for CTA: "${ctaTarget}"
    - Brand Guidelines: "${brandGuidelines || 'N/A'}"

    USER'S CHOSEN CONCEPTS:
    1. Title: "${selectedIdeas[0].title}", Summary: "${selectedIdeas[0].summary}"
    2. Title: "${selectedIdeas[1].title}", Summary: "${selectedIdeas[1].summary}"
    
    For EACH of the two chosen concepts, generate a complete plan tailored to the TARGET FORMAT.
    1.  **Expand Idea:** Transform the summary into a full professional concept.
    2.  **Detail Setup:** Provide expert-level details. For a still, this is 'shootSetup'. For a video, this is 'sceneDescription'.
    3.  **Provide Tech Specs:** Recommend high-end cameras, lenses, and settings appropriate for the format. Include video-specific details like camera movement and sound design if it's a video.
    4.  **Craft Ad Copy:** Write a compelling hook, ad copy, and a strong CTA using "${ctaTarget}".
    5.  **Justify Trend:** Explain why this execution will be attention-grabbing and lead to high CTR for a ${format}.

    Output a JSON array containing exactly TWO ad concept objects, one for each selected idea.`;
    
    const technicalSpecsProps = {
        camera: { type: Type.STRING, description: 'Recommended professional camera types (e.g., Full-Frame DSLR, Cinema Camera).' },
        lenses: { type: Type.STRING, description: `Recommended high-grade lenses (Still) or lens style (Video).` },
        angles: { type: Type.STRING, description: `Specific, attention-grabbing camera angles (Still) or key shots (Video).` },
        specs: { type: Type.STRING, description: `Professional image specs (Still) or resolution/framerate (Video).` },
        mood: { type: Type.STRING, description: 'Suggested mood or effect, explained in detail.' },
        ...(isVideo && {
            cameraMovement: { type: Type.STRING, description: 'Dynamic camera movements (e.g., dolly zoom, tracking shot).' },
            editingStyle: { type: Type.STRING, description: 'Pacing and style of the video edit (e.g., fast cuts, slow motion).' },
            soundDesign: { type: Type.STRING, description: 'Key audio elements, music style, and sound effects.' },
        })
    };

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [ { text: prompt }, imagePart] },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        optionName: { type: Type.STRING, description: 'A catchy name for this ad concept, derived from the initial idea title.' },
                        conceptSummary: { type: Type.STRING, description: 'A brief summary of the ad concept, expanded from the initial idea.' },
                        shootSetup: { type: Type.STRING, description: isVideo ? 'Detailed overview of the scene: setting, props, key actions.' : 'Detailed overview of the professional studio/location setup: background, props, lighting, ambience.' },
                        technicalSpecs: {
                            type: Type.OBJECT,
                            properties: technicalSpecsProps,
                            required: Object.keys(technicalSpecsProps),
                        },
                        stylingNotes: { type: Type.STRING, description: 'Detailed styling notes for a high-end shoot (wardrobe, product placement).' },
                        postProduction: { type: Type.STRING, description: isVideo ? 'Advanced post-production tips: color grading, VFX, on-screen text.' : 'Advanced post-production tips for a commercial look: retouching, compositing.' },
                        hookLine: { type: Type.STRING, description: 'A trending, high-CTR hook line for the ad.' },
                        adCopy: { type: Type.STRING, description: 'Concise, persuasive ad copy optimized for conversions.' },
                        cta: { type: Type.STRING, description: 'A strong Call-to-Action mentioning the provided website/contact.' },
                        trendReasoning: { type: Type.STRING, description: `Why this specific high-end execution is trending and optimized for high CTR for a ${format}.` },
                        format: { type: Type.STRING, description: 'The format of the advert.', enum: ['Still Image', 'Short Video'] },
                        ...(isVideo && { videoDuration: { type: Type.STRING, description: 'The total duration of the video (e.g., "8-10 seconds").' } })
                    },
                    required: [
                        'optionName', 'conceptSummary', 'shootSetup', 'technicalSpecs', 
                        'stylingNotes', 'postProduction', 'hookLine', 'adCopy', 'cta', 'trendReasoning', 'format'
                    ],
                }
            },
        }
    });
    
    try {
        return JSON.parse(response.text.trim());
    } catch (e) {
        console.error("Failed to parse JSON for full concepts:", response.text);
        throw new Error("The AI returned an invalid response for the detailed concepts.");
    }
};

// Step 4: Generate final hooks and CTAs based on the generated concepts.
export const generateHooksAndCtas = async (
    imagePart: GenerativePart,
    adConcepts: AdConcept[]
): Promise<HooksAndCtas> => {
    const prompt = `You are an expert copywriter specializing in direct response advertising. You have been given a product image and two fully developed, high-end ad concepts.
    Your task is to generate a list of punchy, high-CTR hook lines and a separate list of compelling one-liner Call-to-Actions (CTAs). These should be inspired by the overall themes of the provided ad concepts but should be general enough to be versatile.

    AD CONCEPTS FOR INSPIRATION:
    1. ${adConcepts[0].optionName}: ${adConcepts[0].conceptSummary}
    2. ${adConcepts[1].optionName}: ${adConcepts[1].conceptSummary}

    Generate 3 unique hooks and 3 unique CTAs.
    - Hooks should be attention-grabbing and create curiosity.
    - CTAs should be clear, urgent, and persuasive.
    - Do not include the placeholder for the URL/website in the CTAs you generate.
    
    Output the hooks and CTAs in the required JSON format.`;
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [ { text: prompt }, imagePart] },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    hooks: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                        description: "3 unique, punchy, and attention-grabbing hook lines for social media ads."
                    },
                    ctas: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                        description: "3 unique, high-conversion, one-liner Call-to-Actions."
                    }
                },
                required: ['hooks', 'ctas']
            },
        }
    });

    try {
        return JSON.parse(response.text.trim());
    } catch (e) {
        console.error("Failed to parse JSON for hooks and CTAs:", response.text);
        throw new Error("The AI returned an invalid response for hooks and CTAs.");
    }
};

// Step 5a: Generate final image prompt for nano banana
export const generateImagePrompts = async (
    imagePart: GenerativePart,
    adConcepts: AdConcept[]
): Promise<ImageGenPrompt[]> => {
    const prompt = `You are an expert prompt engineer for generative image models like 'gemini-2.5-flash-image' (nano banana). You will be given two finalized, professional ad concepts for a still image.
    Your task is to synthesize all the creative and technical details from EACH concept into a single, highly-descriptive, and effective JSON string prompt for image generation. This prompt should be a single string, not a complex object.
    The prompt should describe the subject, scene, lighting, composition, style, and camera parameters in rich detail to create the desired image.

    FINALIZED AD CONCEPTS:
    1. Concept Name: "${adConcepts[0].optionName}". Details: ${JSON.stringify(adConcepts[0])}
    2. Concept Name: "${adConcepts[1].optionName}". Details: ${JSON.stringify(adConcepts[1])}

    Output a JSON array containing two objects. Each object must have a 'conceptName' and a 'prompt' which is the final, detailed JSON string for the image model.`;
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [ { text: prompt }, imagePart] },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        conceptName: { type: Type.STRING },
                        prompt: { type: Type.STRING, description: "A detailed JSON string prompt for an image generation model." }
                    },
                    required: ['conceptName', 'prompt']
                }
            },
        }
    });
    try {
        return JSON.parse(response.text.trim());
    } catch (e) {
        console.error("Failed to parse JSON for image prompts:", response.text);
        throw new Error("The AI returned an invalid response for the image prompts.");
    }
};

// Step 5b: Generate final video script
export const generateVideoScripts = async (
    imagePart: GenerativePart,
    adConcepts: AdConcept[]
): Promise<VideoScript[]> => {
    const prompt = `You are a professional AI scriptwriter and video producer. You will be given two finalized, creative concepts for a short 8-10 second video ad.
    Your task is to write a detailed, shot-by-shot script for EACH concept. The script should be formatted clearly in a single string, using markdown for structure. It must describe the visuals, camera action, audio/sound effects, and any on-screen text for the short video.

    FINALIZED VIDEO CONCEPTS:
    1. Concept Name: "${adConcepts[0].optionName}". Details: ${JSON.stringify(adConcepts[0])}
    2. Concept Name: "${adConcepts[1].optionName}". Details: ${JSON.stringify(adConcepts[1])}

    Output a JSON array containing two objects. Each object must have a 'conceptName' and a 'script' which is the final, detailed, markdown-formatted script string.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [ { text: prompt }, imagePart] },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        conceptName: { type: Type.STRING },
                        script: { type: Type.STRING, description: "A detailed, markdown-formatted script for a short video." }
                    },
                    required: ['conceptName', 'script']
                }
            },
        }
    });
    try {
        return JSON.parse(response.text.trim());
    } catch (e) {
        console.error("Failed to parse JSON for video scripts:", response.text);
        throw new Error("The AI returned an invalid response for the video scripts.");
    }
};
