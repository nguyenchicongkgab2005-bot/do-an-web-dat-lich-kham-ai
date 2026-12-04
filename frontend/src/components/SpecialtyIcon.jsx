import React from 'react';
import {
  Activity,
  Baby,
  Bone,
  Brain,
  Ear,
  HeartPulse,
  Sparkles,
  Stethoscope,
} from 'lucide-react';

const ICON_MAP = {
  Stethoscope,
  HeartPulse,
  Ear,
  Sparkles,
  Activity,
  Bone,
  Brain,
  Baby,
};

export default function SpecialtyIcon({ name, className = 'w-6 h-6' }) {
  const Icon = ICON_MAP[name] || Stethoscope;
  return <Icon className={className} />;
}
