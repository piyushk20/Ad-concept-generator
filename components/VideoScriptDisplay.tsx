import React, { useState } from 'react';
import { VideoScript } from '../types';

interface VideoScriptDisplayProps {
  scripts: VideoScript[];
}

const VideoScriptDisplay: React.FC<VideoScriptDisplayProps> = ({ scripts }) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="bg-gray-800 rounded-xl shadow-lg p-6 space-y-6">
      <h3 className="text-center text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">
        Final Video Scripts
      </h3>
      <div className="space-y-6">
        {scripts.map((script, index) => (
          <div key={index} className="bg-gray-900/50 p-4 rounded-lg">
             <div className="flex justify-between items-center mb-2">
                <h4 className="font-semibold text-lg text-white">{script.conceptName}</h4>
                <button
                    onClick={() => handleCopy(script.script, index)}
                    className="bg-gray-700 hover:bg-gray-600 text-white text-xs font-bold py-1 px-3 rounded-md transition-colors duration-200"
                >
                    {copiedIndex === index ? 'Copied!' : 'Copy'}
                </button>
            </div>
            <div className="bg-gray-900 p-3 rounded-md text-gray-300 text-sm whitespace-pre-wrap prose prose-invert prose-sm">
                <div dangerouslySetInnerHTML={{ __html: script.script.replace(/\n/g, '<br />') }} />
            </div>
          </div>
        ))}
      </div>
      <p className="text-center text-xs text-gray-500 mt-2">Use these detailed scripts as a shot-by-shot guide to produce your short video advert.</p>
    </div>
  );
};

export default VideoScriptDisplay;
