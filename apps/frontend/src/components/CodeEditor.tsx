'use client';

import { Editor } from '@monaco-editor/react';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: string;
  height?: string;
}

export default function CodeEditor({ value, onChange, language, height = '400px' }: CodeEditorProps) {
  const handleEditorChange = (value: string | undefined) => {
    onChange(value || '');
  };

  const getMonacoLanguage = (lang: string) => {
    const mapping: { [key: string]: string } = {
      PYTHON: 'python',
      JAVASCRIPT: 'javascript',
      TYPESCRIPT: 'typescript',
      JAVA: 'java',
      CPP: 'cpp',
    };
    return mapping[lang] || 'javascript';
  };

  return (
    <Editor
      height={height}
      language={getMonacoLanguage(language)}
      value={value}
      onChange={handleEditorChange}
      theme="vs-dark"
      options={{
        minimap: { enabled: false },
        fontSize: 14,
        lineNumbers: 'on',
        scrollBeyondLastLine: false,
        automaticLayout: true,
        tabSize: 2,
      }}
    />
  );
}