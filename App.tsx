// App.tsx

import React, { useState, useCallback, useRef, useEffect } from 'react';
// Import the necessary functions from the service file
import { analyzeDamage, startChatSession, sendMessageStream } from './api/aiservice'; 

// Types
interface AnalysisResult {
  severity: string;
  damageAssessment: string;
  actionableGuidance: string[];
  beforeImagePrompt: string;
}

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

// --- ICON COMPONENTS (No change) ---
// ... (Your icon components here) ...
const UploadIcon = () => (
  <svg className="mx-auto h-12 w-12 text-slate-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
    <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const TrashIcon = ({ className = "w-6 h-6" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

const LocationMarkerIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const CheckCircleIcon = ({ className = "w-6 h-6" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const SendIcon = ({ className = "w-6 h-6" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
  </svg>
);

const BotIcon = ({ className = "w-6 h-6" }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 20 20">
    <path d="M2 5a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V5zm3.293 1.293a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 01-1.414-1.414L7.586 10 5.293 7.707a1 1 0 010-1.414zM11 12a1 1 0 100 2h3a1 1 0 100-2h-3z" />
  </svg>
);
// --- END ICON COMPONENTS ---

// File Upload Component (No change)
// ... (Your FileUpload component here) ...
interface FileUploadProps {
  onFilesUpdate: (files: File[]) => void;
}

interface FilePreview {
  file: File;
  url: string;
}

const FileUpload: React.FC<FileUploadProps> = ({ onFilesUpdate }) => {
  const [previews, setPreviews] = useState<FilePreview[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const addFiles = useCallback((newFiles: FileList | null) => {
    if (!newFiles) return;

    const filesArray = Array.from(newFiles).filter(file => file.type.startsWith('image/'));
    const newPreviews: FilePreview[] = [];
    
    let processedCount = 0;
    filesArray.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        newPreviews.push({ file, url: reader.result as string });
        processedCount++;
        if (processedCount === filesArray.length) {
          setPreviews(prev => {
            const updatedPreviews = [...prev, ...newPreviews];
            onFilesUpdate(updatedPreviews.map(p => p.file));
            return updatedPreviews;
          });
        }
      };
      reader.readAsDataURL(file);
    });
  }, [onFilesUpdate]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    addFiles(event.target.files);
    if (event.target) event.target.value = '';
  };

  const removeFile = (fileName: string) => {
    setPreviews(prev => {
      const updatedPreviews = prev.filter(p => p.file.name !== fileName);
      onFilesUpdate(updatedPreviews.map(p => p.file));
      return updatedPreviews;
    });
  };

  return (
    <div>
      <label className="block text-sm font-medium text-slate-300 mb-2">
        Upload Damaged Area Photos (Multiple Allowed)
      </label>
      <div 
        className="mt-1 flex justify-center items-center px-6 pt-5 pb-6 border-2 border-slate-700 border-dashed rounded-lg cursor-pointer hover:border-cyan-500 transition-colors duration-200 min-h-64 bg-slate-900"
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept="image/*"
          multiple
          onChange={handleFileChange}
        />
        {previews.length === 0 ? (
          <div className="space-y-1 text-center">
            <UploadIcon />
            <div className="flex text-sm text-slate-400">
              <p className="pl-1">Click to upload or drag and drop</p>
            </div>
            <p className="text-xs text-slate-500">PNG, JPG, GIF up to 10MB</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {previews.map((preview, index) => (
              <div key={index} className="relative group aspect-square">
                <img src={preview.url} alt={`Preview ${index}`} className="w-full h-full object-cover rounded-md" />
                <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={(e) => { e.stopPropagation(); removeFile(preview.file.name); }} className="text-white p-2 bg-red-600 rounded-full hover:bg-red-500">
                    <TrashIcon className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {previews.length > 0 && (
        <div className="mt-2 text-sm text-slate-400">
          <span>{previews.length} image(s) selected. Click area to add more.</span>
        </div>
      )}
    </div>
  );
};
// --- END File Upload Component ---


// Result Card Component (No change)
// ... (Your ResultCard component here) ...
interface ResultCardProps {
  result: AnalysisResult;
}

const ResultCard: React.FC<ResultCardProps> = ({ result }) => {
  const getSeverityColor = (severity?: string): string => {
    switch (severity?.toLowerCase()) {
      case 'critical': return 'bg-red-900 border-red-700';
      case 'high': return 'bg-orange-900 border-orange-700';
      case 'moderate': return 'bg-yellow-900 border-yellow-700';
      default: return 'bg-blue-900 border-blue-700';
    }
  };

  return (
    <div className="bg-slate-800/50 rounded-2xl shadow-2xl p-6 border border-slate-700 max-w-3xl mx-auto">
      <div className={`${getSeverityColor(result.severity)} rounded-lg p-4 mb-6 border-2`}>
        <h3 className="text-xl font-bold text-white mb-2">Severity: {result.severity}</h3>
      </div>
      
      <div className="space-y-6">
        <div>
          <h4 className="text-lg font-semibold text-cyan-400 mb-2">Damage Assessment</h4>
          <p className="text-slate-300 leading-relaxed">{result.damageAssessment}</p>
        </div>
        
        <div>
          <h4 className="text-lg font-semibold text-cyan-400 mb-2">Immediate Safety Guidance</h4>
          <ul className="space-y-2">
            {result.actionableGuidance.map((guidance, index) => (
              <li key={index} className="flex items-start">
                <span className="text-cyan-400 mr-2">•</span>
                <span className="text-slate-300">{guidance}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
// --- END Result Card Component ---


// Chatbot Component - UPDATED
interface ChatbotProps {
  analysisResult: AnalysisResult;
  chatSession: any; // Added prop
  sendMessageStream: (session: any, message: string) => AsyncGenerator<{ text: string }>; // Added prop
}

const Chatbot: React.FC<ChatbotProps> = ({ analysisResult, chatSession, sendMessageStream }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Check if analysisResult is valid before setting initial message
    if (analysisResult?.severity) {
      const initialMessage: ChatMessage = {
        role: 'model',
        text: `Hello! I've completed the damage assessment. The severity level is **${analysisResult.severity}**. I'm here to answer any questions about safety measures, next steps, or clarifications about the damage. What would you like to know?`
      };
      setMessages([initialMessage]);
    }
  }, [analysisResult]);

  useEffect(() => {
    const el = chatContainerRef.current;
    if (el) {
      el.scrollTo({
        top: el.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [messages]);
  
  // Removed redundant getContextualResponse fallback logic

  const handleSendMessage = async (e: React.FormEvent | React.KeyboardEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || !chatSession) return;

    const userMessage = { role: 'user' as const, text: input };
    setMessages(prev => [...prev, userMessage]);
    const userQuestion = input;
    setInput('');
    setIsLoading(true);

    try {
      // Add empty model message for streaming
      setMessages(prev => [...prev, { role: 'model' as const, text: '' }]);
      
      // Use the passed-in function and session object
      const result = sendMessageStream(chatSession, userQuestion); 
      let fullResponse = '';
      
      for await (const chunk of result) {
        const chunkText = chunk.text;
        fullResponse += chunkText;
        
        // Update the last message with accumulated text
        setMessages(prev => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1] = { role: 'model' as const, text: fullResponse };
          return newMessages;
        });
      }
    } catch (err) {
      console.error('Chat error:', err);
      // Display a general error message if API fails
      const aiResponse = {
        role: 'model' as const,
        text: "I apologize, but I encountered an error. Please ensure you have a stable network connection and try your question again."
      };
      setMessages(prev => {
        const newMessages = [...prev];
        if (newMessages[newMessages.length - 1]?.text === '') {
          newMessages[newMessages.length - 1] = aiResponse;
        } else {
          newMessages.push(aiResponse);
        }
        return newMessages;
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 rounded-3xl shadow-2xl border-2 border-slate-700/50 max-w-4xl mx-auto backdrop-blur-sm">
      <div className="bg-gradient-to-r from-cyan-900/30 to-blue-900/30 p-5 border-b-2 border-slate-700/50 rounded-t-3xl">
        <div className="flex items-center justify-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg">
            <BotIcon className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-blue-300">AI Disaster Guide</h2>
            <p className="text-xs text-slate-400">Ask me anything about your situation</p>
          </div>
        </div>
      </div>
      
      <div ref={chatContainerRef} className="p-5 h-96 overflow-y-auto space-y-4 bg-slate-900/30">
        {messages.map((msg, index) => (
          <div key={index} className={`flex items-start gap-3 ${msg.role === 'user' ? 'justify-end' : ''} animate-fadeIn`}>
            {msg.role === 'model' && (
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center flex-shrink-0 shadow-md">
                <BotIcon className="w-5 h-5 text-white" />
              </div>
            )}
            <div className={`max-w-2xl p-4 rounded-2xl shadow-lg ${
              msg.role === 'user' 
                ? 'bg-gradient-to-br from-cyan-600 to-cyan-700 text-white rounded-tr-sm' 
                : 'bg-gradient-to-br from-slate-700 to-slate-800 text-slate-100 rounded-tl-sm border border-slate-600/50'
            }`}>
              {/* Dangerous set HTML is acceptable for markdown rendering in this context */}
              <p className="text-sm leading-relaxed whitespace-pre-line" dangerouslySetInnerHTML={{ 
                __html: msg.text
                  .replace(/\*\*(.*?)\*\*/g, '<strong class="text-cyan-300 font-semibold">$1</strong>')
                  .replace(/\n•/g, '\n<span class="text-cyan-400">•</span>')
                  .replace(/⚠️/g, '<span class="text-yellow-400">⚠️</span>')
              }} />
            </div>
            {msg.role === 'user' && (
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-slate-600 to-slate-700 flex items-center justify-center flex-shrink-0 shadow-md">
                <svg className="w-5 h-5 text-slate-200" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                </svg>
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className="flex items-start gap-3 animate-fadeIn">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center flex-shrink-0 shadow-md">
              <BotIcon className="w-5 h-5 text-white" />
            </div>
            <div className="bg-gradient-to-br from-slate-700 to-slate-800 p-4 rounded-2xl rounded-tl-sm shadow-lg border border-slate-600/50">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 bg-cyan-400 rounded-full animate-bounce"></span>
                <span className="w-2.5 h-2.5 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></span>
                <span className="w-2.5 h-2.5 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
              </div>
            </div>
          </div>
        )}
      </div>
      
      <div className="p-4 border-t-2 border-slate-700/50 bg-slate-800/50 rounded-b-3xl">
        <div className="flex items-center gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage(e)}
            placeholder="Ask about safety, insurance, repairs, timeline..."
            className="flex-grow bg-slate-900 border-2 border-slate-600 rounded-xl p-3.5 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all duration-200 placeholder-slate-500 text-slate-100"
            disabled={isLoading || !chatSession} // Disable if no chatSession
          />
          <button
            onClick={handleSendMessage}
            disabled={isLoading || !input.trim() || !chatSession} // Disable if no chatSession
            className="bg-gradient-to-r from-cyan-600 to-blue-600 text-white p-3.5 rounded-xl hover:from-cyan-500 hover:to-blue-500 disabled:from-slate-700 disabled:to-slate-700 disabled:cursor-not-allowed transition-all duration-300 shadow-lg hover:shadow-cyan-500/50 transform hover:scale-105 active:scale-95"
          >
            <SendIcon className="w-6 h-6" />
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <button 
            onClick={() => setInput("What should I do first?")} 
            className="text-xs bg-slate-700/50 hover:bg-slate-600 text-slate-300 px-3 py-1.5 rounded-full transition-colors"
            disabled={!chatSession}
          >
            What should I do first?
          </button>
          <button 
            onClick={() => setInput("Is it safe to stay here?")} 
            className="text-xs bg-slate-700/50 hover:bg-slate-600 text-slate-300 px-3 py-1.5 rounded-full transition-colors"
            disabled={!chatSession}
          >
            Is it safe?
          </button>
          <button 
            onClick={() => setInput("How do I file an insurance claim?")} 
            className="text-xs bg-slate-700/50 hover:bg-slate-600 text-slate-300 px-3 py-1.5 rounded-full transition-colors"
            disabled={!chatSession}
          >
            Insurance claim?
          </button>
        </div>
      </div>
    </div>
  );
};

// Main App - UPDATED
type Location = { lat: number; lng: number };

const App: React.FC = () => {
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [description, setDescription] = useState<string>('');
  const [location, setLocation] = useState<Location | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [chatSession, setChatSession] = useState<any>(null); // New state for chat session
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleFilesUpdate = (files: File[]) => {
    setImageFiles(files);
    
    // Reset results/chat on new files
    setAnalysisResult(null);
    setChatSession(null); 
    setError(null);
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setError(null);
      },
      () => {
        setError("Unable to retrieve your location. Please ensure location services are enabled.");
      }
    );
  };

  const handleAnalyzeClick = async () => {
    if (imageFiles.length === 0) {
      setError('Please upload at least one image of the damage.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setAnalysisResult(null);
    setChatSession(null); // Ensure session is reset

    try {
      // Use the imported analyzeDamage function
      const analysisData = await analyzeDamage(imageFiles, description, location);
      
      // Update result state
      setAnalysisResult(analysisData);
      
      // Initialize chat session using the imported function and store it in state
      const newChatSession = startChatSession(analysisData);
      setChatSession(newChatSession);

    } catch (err) {
      console.error('Error:', err);
      setError(err instanceof Error ? err.message : 'Failed to analyze damage. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const resetState = () => {
    setImageFiles([]);
    setDescription('');
    setAnalysisResult(null);
    setChatSession(null); // Reset chat session
    setLocation(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-gray-200">
      <header className="bg-slate-800 shadow-lg border-b border-slate-700">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-blue-400"> RescYou:AI Disaster Management Guide</h1>
          <p className="text-slate-400 mt-2">AI damage assessment and guidance</p>
        </div>
      </header>

      <main className="container mx-auto p-4 md:p-8">
        {!analysisResult && !isLoading && (
          <div className="max-w-3xl mx-auto bg-slate-800/50 rounded-2xl shadow-2xl p-6 md:p-8 border border-slate-700">
            <h2 className="text-2xl font-bold text-blue-400 mb-4">Report Damage</h2>
            <p className="text-slate-400 mb-6">Upload photos of the affected area and provide a brief description to receive an AI damage assessment and safety guidance.</p>
            
            <div className="space-y-6">
              <FileUpload onFilesUpdate={handleFilesUpdate} />

              <div>
                <label htmlFor="description" className="block text-sm font-medium text-slate-300 mb-2">
                  Description / Context
                </label>
                <textarea
                  id="description"
                  rows={4}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition duration-200 placeholder-slate-500"
                  placeholder="e.g., 'I see large cracks in the foundation...'"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Add Location (Optional)
                </label>
                {!location ? (
                  <button
                    onClick={handleGetLocation}
                    className="w-full flex items-center justify-center gap-2 bg-slate-700 text-slate-200 font-bold py-3 px-4 rounded-lg hover:bg-slate-600 transition-colors duration-300"
                  >
                    <LocationMarkerIcon />
                    Add Current Location
                  </button>
                ) : (
                  <div className="bg-slate-900 border border-slate-700 rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2 text-green-400 font-semibold">
                          <CheckCircleIcon className="w-5 h-5"/>
                          Location Added
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          Lat: {location.lat.toFixed(5)}, Lng: {location.lng.toFixed(5)}
                        </p>
                      </div>
                      <button onClick={() => setLocation(null)} className="text-slate-500 hover:text-slate-300 text-sm">Remove</button>
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={handleAnalyzeClick}
                disabled={imageFiles.length === 0 || isLoading}
                className="w-full bg-cyan-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-cyan-500 disabled:bg-slate-700 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105"
              >
                Analyze Damage
              </button>
            </div>
          </div>
        )}

        {isLoading && (
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-16 w-16 border-b-2 border-cyan-400"></div>
            <p className="mt-4 text-lg text-cyan-400 animate-pulse">Analyzing damage from images and description...</p>
          </div>
        )}

        {error && (
          <div className="max-w-3xl mx-auto bg-red-900/50 border border-red-700 text-red-200 px-4 py-3 rounded-lg relative" role="alert">
            <strong className="font-bold">Error: </strong>
            <span className="block sm:inline">{error}</span>
            <button onClick={() => setError(null)} className="absolute top-0 bottom-0 right-0 px-4 py-3">
              <svg className="fill-current h-6 w-6 text-red-400" role="button" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                <path d="M14.348 14.849a1.2 1.2 0 0 1-1.697 0L10 11.819l-2.651 3.029a1.2 1.2 0 1 1-1.697-1.697l2.758-3.15-2.759-3.152a1.2 1.2 0 1 1 1.697-1.697L10 8.183l2.651-3.031a1.2 1.2 0 1 1 1.697 1.697l-2.758 3.152 2.758 3.15a1.2 1.2 0 0 1 0 1.698z"/>
              </svg>
            </button>
          </div>
        )}

        {analysisResult && (
          <div className="space-y-8">
            <div className="flex justify-center">
              <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700 flex items-center space-x-3">
                <svg className="w-6 h-6 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-slate-300">Analysis complete. Review your results and ask follow-up questions below.</p>
              </div>
            </div>
            <ResultCard result={analysisResult} />
            <Chatbot 
              analysisResult={analysisResult} 
              chatSession={chatSession} // Pass the session object
              sendMessageStream={sendMessageStream} // Pass the stream function
            />
            <div className="text-center pt-4">
              <button
                onClick={resetState}
                className="bg-slate-700 text-white font-bold py-3 px-6 rounded-lg hover:bg-slate-600 transition-colors duration-300"
              >
                Start New Analysis
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App