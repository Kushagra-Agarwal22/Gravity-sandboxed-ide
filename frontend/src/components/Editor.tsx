import React from 'react';
import Editor, { Monaco } from '@monaco-editor/react';

interface CodeEditorProps {
  language: string;
  code: string;
  onChange: (value: string | undefined) => void;
  fileName: string;
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  language,
  code,
  onChange,
  fileName,
}) => {
  const handleEditorWillMount = (monaco: Monaco) => {
    // Custom editor configuration can go here
  };

  const handleEditorDidMount = (editor: any, monaco: Monaco) => {
    // Configure default tab/space sizes
    editor.getModel()?.updateOptions({ tabSize: 4 });
  };

  return (
    <div className="editor-container">
      <div className="editor-tab-header">
        <span className="tab-icon">📄</span>
        <span className="tab-title">{fileName}</span>
      </div>
      <div className="editor-monaco-wrapper">
        <Editor
          height="100%"
          language={language}
          value={code}
          onChange={onChange}
          theme="vs-dark"
          beforeMount={handleEditorWillMount}
          onMount={handleEditorDidMount}
          options={{
            fontSize: 14,
            fontFamily: "'Fira Code', 'Courier New', monospace",
            minimap: { enabled: true },
            lineNumbers: 'on',
            roundedSelection: true,
            scrollBeyondLastLine: false,
            readOnly: false,
            cursorStyle: 'line',
            cursorBlinking: 'smooth',
            automaticLayout: true,
            padding: { top: 12, bottom: 12 },
          }}
        />
      </div>
    </div>
  );
};
