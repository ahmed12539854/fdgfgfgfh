
import React, { useState, useCallback, useRef } from 'react';
import { SubtitleEntry, TranslationStatus, TranslationProgress } from './types';
import { parseSRT, stringifySRT } from './utils/srtParser';
import { translateBatchToEgyptian } from './services/geminiService';
import { 
  Upload, 
  FileText, 
  Download, 
  RefreshCw, 
  AlertCircle, 
  CheckCircle,
  Play
} from 'lucide-react';

const BATCH_SIZE = 15;

const App: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [subtitles, setSubtitles] = useState<SubtitleEntry[]>([]);
  const [status, setStatus] = useState<TranslationStatus>(TranslationStatus.IDLE);
  const [progress, setProgress] = useState<TranslationProgress>({ current: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.name.endsWith('.srt')) {
      setFile(selectedFile);
      setError(null);
      setStatus(TranslationStatus.IDLE);
      setSubtitles([]);
    } else {
      setError('من فضلك اختر ملف بصيغة .srt فقط');
    }
  };

  const startTranslation = async () => {
    if (!file) return;

    try {
      setStatus(TranslationStatus.PARSING);
      const text = await file.text();
      const parsedEntries = parseSRT(text);
      
      if (parsedEntries.length === 0) {
        throw new Error('الملف فارغ أو غير صالح');
      }

      setSubtitles(parsedEntries);
      setProgress({ current: 0, total: parsedEntries.length });
      setStatus(TranslationStatus.TRANSLATING);

      const translatedEntries = [...parsedEntries];
      
      for (let i = 0; i < parsedEntries.length; i += BATCH_SIZE) {
        const batch = parsedEntries.slice(i, i + BATCH_SIZE);
        const translatedTexts = await translateBatchToEgyptian(batch);
        
        translatedTexts.forEach((text, index) => {
          if (translatedEntries[i + index]) {
            translatedEntries[i + index].translatedText = text;
          }
        });

        const newCurrent = Math.min(i + BATCH_SIZE, parsedEntries.length);
        setProgress({ current: newCurrent, total: parsedEntries.length });
        setSubtitles([...translatedEntries]);
      }

      setStatus(TranslationStatus.COMPLETED);
    } catch (err: any) {
      console.error(err);
      setError('حدث خطأ أثناء الترجمة. تأكد من أن الملف سليم وحاول مرة أخرى.');
      setStatus(TranslationStatus.ERROR);
    }
  };

  const downloadFile = () => {
    const srtContent = stringifySRT(subtitles);
    const blob = new Blob([srtContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `translated_eg_${file?.name || 'subtitles.srt'}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const progressPercentage = progress.total > 0 ? (progress.current / progress.total) * 100 : 0;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center py-12 px-4">
      <header className="max-w-4xl w-full text-center mb-12">
        <h1 className="text-4xl md:text-6xl font-extrabold mb-4 bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">
          مترجم الأفلام المصري 🎬
        </h1>
        <p className="text-xl text-slate-400">
          حوّل أي ترجمة للهجة المصرية العامية بلمسة ذكاء اصطناعي
        </p>
      </header>

      <main className="max-w-4xl w-full flex flex-col gap-8">
        {/* Upload Section */}
        <div className="bg-slate-800 border-2 border-dashed border-slate-700 rounded-3xl p-10 flex flex-col items-center justify-center transition-all hover:border-blue-500/50">
          {!file ? (
            <div className="flex flex-col items-center cursor-pointer" onClick={() => fileInputRef.current?.click()}>
              <div className="bg-blue-500/10 p-6 rounded-full mb-6">
                <Upload className="w-12 h-12 text-blue-500" />
              </div>
              <h3 className="text-2xl font-bold mb-2">ارفع ملف الـ SRT</h3>
              <p className="text-slate-400 mb-6">اسحب الملف هنا أو اضغط للاختيار</p>
              <button className="bg-blue-600 hover:bg-blue-700 px-8 py-3 rounded-xl font-bold transition-all transform hover:scale-105">
                اختيار ملف
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept=".srt"
              />
            </div>
          ) : (
            <div className="w-full flex flex-col items-center">
              <div className="flex items-center gap-4 bg-slate-700/50 p-6 rounded-2xl w-full max-w-md mb-8">
                <FileText className="w-10 h-10 text-blue-400" />
                <div className="flex-1 overflow-hidden">
                  <p className="font-bold truncate text-lg">{file.name}</p>
                  <p className="text-sm text-slate-400">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
                <button 
                  onClick={() => { setFile(null); setSubtitles([]); setStatus(TranslationStatus.IDLE); }}
                  className="text-slate-400 hover:text-red-400"
                >
                  تغيير
                </button>
              </div>

              {status === TranslationStatus.IDLE && (
                <button 
                  onClick={startTranslation}
                  className="flex items-center gap-3 bg-indigo-600 hover:bg-indigo-700 px-10 py-4 rounded-2xl font-bold text-xl transition-all shadow-lg shadow-indigo-900/40"
                >
                  <Play className="fill-current" />
                  ابدأ الترجمة للمصري
                </button>
              )}

              {status === TranslationStatus.TRANSLATING && (
                <div className="w-full max-w-md">
                  <div className="flex justify-between mb-2">
                    <span className="text-indigo-400 font-bold">جاري الترجمة...</span>
                    <span>{progress.current} / {progress.total}</span>
                  </div>
                  <div className="w-full h-4 bg-slate-700 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 transition-all duration-300"
                      style={{ width: `${progressPercentage}%` }}
                    />
                  </div>
                </div>
              )}

              {status === TranslationStatus.COMPLETED && (
                <div className="flex flex-col items-center gap-6">
                  <div className="flex items-center gap-2 text-green-400 font-bold text-xl">
                    <CheckCircle className="w-6 h-6" />
                    خلصنا الترجمة يا بطل!
                  </div>
                  <button 
                    onClick={downloadFile}
                    className="flex items-center gap-3 bg-green-600 hover:bg-green-700 px-10 py-4 rounded-2xl font-bold text-xl transition-all shadow-lg shadow-green-900/40"
                  >
                    <Download />
                    تحميل الملف المترجم
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl flex items-center gap-3">
            <AlertCircle className="shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Subtitles Preview Area */}
        {subtitles.length > 0 && (
          <div className="bg-slate-800 rounded-3xl p-8 overflow-hidden">
            <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <RefreshCw className={`w-6 h-6 ${status === TranslationStatus.TRANSLATING ? 'animate-spin text-indigo-400' : 'text-slate-400'}`} />
              معاينة الترجمة
            </h3>
            <div className="max-h-96 overflow-y-auto pr-4 space-y-4 custom-scrollbar">
              {subtitles.slice(0, 100).map((sub) => (
                <div key={sub.id} className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-900/50 p-4 rounded-xl border border-slate-700">
                  <div>
                    <span className="text-xs text-slate-500 block mb-1 font-mono uppercase">Original ({sub.startTime})</span>
                    <p className="text-slate-300 text-sm ltr font-sans text-left">{sub.text}</p>
                  </div>
                  <div className="border-t md:border-t-0 md:border-r border-slate-700 pt-4 md:pt-0 md:pr-4">
                    <span className="text-xs text-indigo-400 block mb-1 font-bold">بالمصري 🇪🇬</span>
                    {sub.translatedText ? (
                      <p className="text-white text-base leading-relaxed">{sub.translatedText}</p>
                    ) : (
                      <div className="h-6 w-3/4 bg-slate-800 animate-pulse rounded"></div>
                    )}
                  </div>
                </div>
              ))}
              {subtitles.length > 100 && (
                <p className="text-center text-slate-500 py-4">... باقي الترجمة تظهر بعد الانتهاء والتحميل ...</p>
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="mt-auto pt-12 text-slate-500 text-sm">
        <p>مصنوع بحب باستخدام Gemini AI • ٢٠٢٤</p>
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(15, 23, 42, 0.1);
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #334155;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #475569;
        }
        [dir="ltr"] .ltr {
          text-align: left;
        }
      `}</style>
    </div>
  );
};

export default App;
