import React from 'react';
import { AdConcept } from '../types';

interface ConceptEditorProps {
  concept: AdConcept;
  onEdit: (field: string, value: string) => void;
}

const EditableField: React.FC<{ label: string; fieldName: string; value: string; onEdit: (field: string, value: string) => void; rows?: number }> = ({ label, fieldName, value, onEdit, rows = 3 }) => (
    <div>
        <label htmlFor={fieldName} className="block text-sm font-medium text-gray-300 mb-2">
            {label}
        </label>
        <textarea
            id={fieldName}
            value={value}
            onChange={(e) => onEdit(fieldName, e.target.value)}
            rows={rows}
            className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-200"
        />
    </div>
);

const ConceptEditor: React.FC<ConceptEditorProps> = ({ concept, onEdit }) => {
  const isVideo = concept.format === 'Short Video';

  return (
    <div className="bg-gray-800 rounded-xl shadow-lg p-6 mt-4 border-t-2 border-blue-500">
      <h3 className="text-xl font-bold text-white mb-6">
        ✏️ Make Changes
      </h3>
      <div className="space-y-6">
        <EditableField label="Concept Summary" fieldName="conceptSummary" value={concept.conceptSummary} onEdit={onEdit} />
        <EditableField label="Hook Line" fieldName="hookLine" value={concept.hookLine} onEdit={onEdit} rows={2} />
        <EditableField label="Ad Copy" fieldName="adCopy" value={concept.adCopy} onEdit={onEdit} rows={4} />
        <EditableField label={isVideo ? "Scene Description" : "Shoot Setup Details"} fieldName="shootSetup" value={concept.shootSetup} onEdit={onEdit} />
        <EditableField label="Styling Notes" fieldName="stylingNotes" value={concept.stylingNotes} onEdit={onEdit} />
        <EditableField label="Post-Production Notes" fieldName="postProduction" value={concept.postProduction} onEdit={onEdit} />
        <EditableField label="Trend Reasoning" fieldName="trendReasoning" value={concept.trendReasoning} onEdit={onEdit} />
        <h4 className="text-lg font-semibold text-white pt-4 border-t border-gray-700">Technical Specs</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <EditableField label="Mood / Effect" fieldName="technicalSpecs.mood" value={concept.technicalSpecs.mood} onEdit={onEdit} />
            <EditableField label="Camera" fieldName="technicalSpecs.camera" value={concept.technicalSpecs.camera} onEdit={onEdit} />
            <EditableField label={isVideo ? "Lens Style" : "Lenses"} fieldName="technicalSpecs.lenses" value={concept.technicalSpecs.lenses} onEdit={onEdit} />
            <EditableField label={isVideo ? "Key Shots / Angles" : "Angles"} fieldName="technicalSpecs.angles" value={concept.technicalSpecs.angles} onEdit={onEdit} />
            <EditableField label={isVideo ? "Resolution / Framerate" : "Image Specs"} fieldName="technicalSpecs.specs" value={concept.technicalSpecs.specs} onEdit={onEdit} />
            {isVideo && (
                <>
                    <EditableField label="Camera Movement" fieldName="technicalSpecs.cameraMovement" value={concept.technicalSpecs.cameraMovement || ''} onEdit={onEdit} />
                    <EditableField label="Editing Style" fieldName="technicalSpecs.editingStyle" value={concept.technicalSpecs.editingStyle || ''} onEdit={onEdit} />
                    <EditableField label="Sound Design" fieldName="technicalSpecs.soundDesign" value={concept.technicalSpecs.soundDesign || ''} onEdit={onEdit} />
                </>
            )}
        </div>
      </div>
    </div>
  );
};

export default ConceptEditor;
