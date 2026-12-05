'use client';

import React from 'react';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';

interface EditorComponentProps {
  value: string;
  onChange: (data: string) => void;
  disabled?: boolean;
}

const EditorComponent: React.FC<EditorComponentProps> = ({ value, onChange, disabled }) => {
  return (
    <CKEditor
      editor={ClassicEditor as any}
      data={value}
      onChange={(_: any, editor: any) => {
        const data = editor.getData();
        onChange(data);
      }}
      disabled={disabled}
    />
  );
};

export default EditorComponent; 