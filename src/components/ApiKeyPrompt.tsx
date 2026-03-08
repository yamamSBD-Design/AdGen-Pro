import { useState, useEffect } from 'react';
import { Key } from 'lucide-react';

export function ApiKeyPrompt({ onKeySelected }: { onKeySelected: () => void }) {
  const [hasKey, setHasKey] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkKey = async () => {
      try {
        // @ts-ignore
        const selected = await window.aistudio?.hasSelectedApiKey();
        setHasKey(!!selected);
        if (selected) onKeySelected();
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    checkKey();
  }, [onKeySelected]);

  const handleSelectKey = async () => {
    try {
      // @ts-ignore
      await window.aistudio?.openSelectKey();
      // Assume success as per instructions
      setHasKey(true);
      onKeySelected();
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) return null;
  if (hasKey) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl">
        <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center mb-6">
          <Key className="w-6 h-6 text-indigo-600" />
        </div>
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">API Key Required</h2>
        <p className="text-gray-600 mb-6">
          This app uses the high-quality Gemini 3 Pro Image model, which requires a paid Google Cloud API key.
          <br /><br />
          <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">
            Learn more about billing
          </a>
        </p>
        <button
          onClick={handleSelectKey}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 px-4 rounded-xl transition-colors"
        >
          Select API Key
        </button>
      </div>
    </div>
  );
}
