'use client';

import React from 'react';
import dynamic from 'next/dynamic';

interface RichTextEditorProps {
  value: string;
  onChange: (data: string) => void;
  disabled?: boolean;
}

// Dynamically import CKEditor with type assertions
const DynamicEditor = dynamic(
  () => import('./EditorComponent').then((mod) => mod.default),
  {
    loading: () => <p>Loading editor...</p>,
    ssr: false
  }
);

const RichTextEditor: React.FC<RichTextEditorProps> = (props) => {
  return <DynamicEditor {...props} />;
};

export default RichTextEditor; 