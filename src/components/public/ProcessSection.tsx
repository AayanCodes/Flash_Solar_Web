import React from 'react';
import { HowWeWorkSection } from './HowWeWorkSection';

interface ProcessSectionProps {
  onDiscussClick?: () => void;
}

export const ProcessSection: React.FC<ProcessSectionProps> = ({ onDiscussClick }) => {
  return <HowWeWorkSection variant="services" onDiscussClick={onDiscussClick} />;
};
