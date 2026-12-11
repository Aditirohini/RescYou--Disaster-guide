export interface AnalysisResult {
  severity: string;
  damageAssessment: string;
  actionableGuidance: string[];
  beforeImagePrompt: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}