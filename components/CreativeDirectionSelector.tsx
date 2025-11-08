import React from 'react';

interface CreativeDirectionSelectorProps {
  directions: string[];
  onSelect: (direction: string) => void;
  selectedDirection: string;
}

const CreativeDirectionSelector: React.FC<CreativeDirectionSelectorProps> = ({ directions, onSelect, selectedDirection }) => {
  return (
    <div className="animate-fade-in space-y-4">
      <div className="text-center">
        <h3 className="text-xl font-bold text-white">Choose a Creative Direction</h3>
        <p className="text-gray-400 mt-1 text-sm">Select a style to guide the AI's creativity.</p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        {directions.map((direction, index) => (
          <button
            key={index}
            onClick={() => onSelect(direction)}
            className={`px-4 py-2 rounded-full font-semibold text-sm transition-all duration-200 border-2
              ${selectedDirection === direction
                ? 'bg-blue-500 border-blue-500 text-white shadow-lg'
                : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600 hover:border-gray-500'
              }`}
          >
            {direction}
          </button>
        ))}
      </div>
    </div>
  );
};

export default CreativeDirectionSelector;
