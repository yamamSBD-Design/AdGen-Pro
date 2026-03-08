import { useState, useEffect, useRef } from 'react';
import { ApiKeyPrompt } from './components/ApiKeyPrompt';
import { generateAdPrompt, generateImage } from './services/ai';
import { Loader2, Image as ImageIcon, Layout, Settings2, Download, ExternalLink, Upload, X, Wand2, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const ASPECT_RATIOS_FLASH = ['1:1', '2:3', '3:2', '3:4', '4:3', '9:16', '16:9', '21:9', '1:4', '4:1'];
const ASPECT_RATIOS_PRO = ['1:1', '3:4', '4:3', '9:16', '16:9'];
const IMAGE_SIZES = ['1K', '2K', '4K'];

const MODELS = [
  { id: 'gemini-3.1-flash-image-preview', name: 'Nano Banana 2 (Flash)', description: 'Fast, supports editing & more ratios' },
  { id: 'gemini-3-pro-image-preview', name: 'Nano Banana Pro', description: 'High fidelity, best for new creations' },
];

export default function App() {
  const [hasKey, setHasKey] = useState(false);
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [selectedRatios, setSelectedRatios] = useState<string[]>(['16:9', '1:1', '9:16']);
  const [imageSize, setImageSize] = useState('1K');
  const [selectedModel, setSelectedModel] = useState(MODELS[0].id);
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [isGeneratingPrompt, setIsGeneratingPrompt] = useState(false);
  const [isGeneratingImages, setIsGeneratingImages] = useState(false);
  const [progress, setProgress] = useState('');
  const [results, setResults] = useState<{ ratio: string, url: string }[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleRequireKey = () => setHasKey(false);
    window.addEventListener('require-api-key', handleRequireKey);
    return () => window.removeEventListener('require-api-key', handleRequireKey);
  }, []);

  // Filter ratios based on model
  const availableRatios = selectedModel === 'gemini-3-pro-image-preview' ? ASPECT_RATIOS_PRO : ASPECT_RATIOS_FLASH;

  useEffect(() => {
    // Deselect invalid ratios when model changes
    setSelectedRatios(prev => prev.filter(r => availableRatios.includes(r)));
  }, [selectedModel]);

  const toggleRatio = (ratio: string) => {
    setSelectedRatios(prev =>
      prev.includes(ratio) ? prev.filter(r => r !== ratio) : [...prev, ratio]
    );
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setUploadedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleGeneratePrompt = async () => {
    if (!description && !url && !uploadedImage) return;
    setIsGeneratingPrompt(true);
    try {
      const prompt = await generateAdPrompt(description, url, !!uploadedImage);
      setGeneratedPrompt(prompt || '');
    } catch (e: any) {
      console.error(e);
      alert(`Error generating prompt: ${e.message}`);
    } finally {
      setIsGeneratingPrompt(false);
    }
  };

  const handleGenerateImages = async () => {
    if (!generatedPrompt) return;
    if (selectedRatios.length === 0) return;

    setIsGeneratingImages(true);
    setResults([]);
    try {
      const fullPrompt = negativePrompt ? `${generatedPrompt} --negative_prompt ${negativePrompt}` : generatedPrompt;

      const newResults = [];
      for (let i = 0; i < selectedRatios.length; i++) {
        const ratio = selectedRatios[i];
        setProgress(`Generating image ${i + 1} of ${selectedRatios.length} (${ratio})...`);
        // Only pass uploadedImage if model is Flash (Pro doesn't support it well for editing/reference in this context)
        const refImage = (selectedModel === 'gemini-3.1-flash-image-preview') ? uploadedImage : undefined;
        
        const imageUrl = await generateImage(fullPrompt, ratio, imageSize, refImage || undefined, selectedModel);
        newResults.push({ ratio, url: imageUrl });
        setResults([...newResults]); // Update incrementally
      }
      setProgress('');
    } catch (e: any) {
      console.error(e);
      alert(`Error generating ads: ${e.message}`);
    } finally {
      setIsGeneratingImages(false);
      setProgress('');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex font-sans text-gray-900">
      {!hasKey && <ApiKeyPrompt onKeySelected={() => setHasKey(true)} />}
      
      {/* Sidebar */}
      <div className="w-96 bg-white border-r border-gray-200 flex flex-col h-screen sticky top-0 overflow-y-auto shrink-0 shadow-sm z-10">
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
            <Layout className="w-5 h-5 text-indigo-600" />
            AdGen Pro
          </h1>
          <p className="text-sm text-gray-500 mt-1">Banner Ad Generator</p>
        </div>

        <div className="p-6 flex-1 flex flex-col gap-6">
          {/* Input Form */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Model</label>
              <select
                value={selectedModel}
                onChange={e => setSelectedModel(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm bg-white"
              >
                {MODELS.map(model => (
                  <option key={model.id} value={model.id}>{model.name}</option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">
                {MODELS.find(m => m.id === selectedModel)?.description}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Product Image
                {selectedModel !== 'gemini-3.1-flash-image-preview' && <span className="text-xs font-normal text-amber-600 ml-2">(Ignored by Pro model)</span>}
              </label>
              {uploadedImage ? (
                <div className="relative rounded-lg border border-gray-200 overflow-hidden group">
                  <img src={uploadedImage} alt="Product" className="w-full h-40 object-cover" />
                  <button
                    onClick={removeImage}
                    className="absolute top-2 right-2 p-1 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-gray-300 rounded-lg p-6 flex flex-col items-center justify-center cursor-pointer hover:border-indigo-500 hover:bg-indigo-50 transition-all"
                >
                  <Upload className="w-8 h-8 text-gray-400 mb-2" />
                  <span className="text-sm text-gray-500 text-center">Click to upload product image</span>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Product URL (Optional)</label>
              <input
                type="url"
                value={url}
                onChange={e => setUrl(e.target.value)}
                placeholder="https://example.com/product"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Product Description</label>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Describe the product, target audience, and desired vibe..."
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm resize-none"
              />
            </div>
            
            <button
              onClick={handleGeneratePrompt}
              disabled={isGeneratingPrompt || (!url && !description && !uploadedImage)}
              className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 text-sm border border-indigo-200"
            >
              {isGeneratingPrompt ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
              Generate Creative Prompt
            </button>

            {generatedPrompt && (
              <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                <label className="block text-sm font-medium text-gray-700 mb-1">Image Prompt</label>
                <textarea
                  value={generatedPrompt}
                  onChange={e => setGeneratedPrompt(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 border border-indigo-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm resize-none bg-indigo-50/30"
                />
              </div>
            )}
            
            {generatedPrompt && (
               <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                <label className="block text-sm font-medium text-gray-700 mb-1">Negative Prompt (Optional)</label>
                <input
                  type="text"
                  value={negativePrompt}
                  onChange={e => setNegativePrompt(e.target.value)}
                  placeholder="text, blurry, watermark, low quality..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm"
                />
              </div>
            )}
          </div>

          <div className="h-px bg-gray-200" />

          {/* Settings */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <Settings2 className="w-4 h-4" />
              Generation Settings
            </h3>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Image Quality</label>
              <select
                value={imageSize}
                onChange={e => setImageSize(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm bg-white"
              >
                {IMAGE_SIZES.map(size => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Aspect Ratios</label>
              <div className="grid grid-cols-2 gap-2">
                {availableRatios.map(ratio => (
                  <label key={ratio} className={`flex items-center justify-center px-3 py-2 rounded-lg border cursor-pointer transition-all text-sm ${selectedRatios.includes(ratio) ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-medium' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={selectedRatios.includes(ratio)}
                      onChange={() => toggleRatio(ratio)}
                    />
                    {ratio}
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-gray-200 bg-gray-50">
          <button
            onClick={handleGenerateImages}
            disabled={isGeneratingImages || !generatedPrompt || selectedRatios.length === 0}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 disabled:cursor-not-allowed text-white font-medium py-2.5 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            {isGeneratingImages ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <ImageIcon className="w-4 h-4" />
                Generate Banners
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-8 bg-gray-50/50">
        <div className="max-w-6xl mx-auto">
          {isGeneratingImages && progress && (
            <div className="mb-8 p-4 bg-indigo-50 text-indigo-700 rounded-xl border border-indigo-100 flex items-center gap-3 shadow-sm">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="font-medium">{progress}</span>
            </div>
          )}

          {results.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8 items-start">
              <AnimatePresence>
                {results.map((result, idx) => (
                  <motion.div
                    key={`${result.ratio}-${idx}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex flex-col"
                  >
                    <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                      <span className="font-mono text-sm font-medium text-gray-600">Ratio {result.ratio}</span>
                      <a
                        href={result.url}
                        download={`banner-${result.ratio.replace(':', 'x')}.png`}
                        className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"
                        title="Download"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    </div>
                    <div className="p-4 flex items-center justify-center bg-gray-100 min-h-[200px]">
                      <img
                        src={result.url}
                        alt={`Generated banner ${result.ratio}`}
                        className="max-w-full max-h-[400px] object-contain rounded shadow-sm"
                      />
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : !isGeneratingImages && (
            <div className="h-full flex flex-col items-center justify-center text-center text-gray-500 mt-32">
              <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-4 shadow-sm">
                <ImageIcon className="w-8 h-8 text-gray-400" />
              </div>
              <h2 className="text-xl font-medium text-gray-900 mb-2">No banners generated yet</h2>
              <p className="max-w-md">Enter a product description and URL, generate a creative prompt, and create high-quality banner ads.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
