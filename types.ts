
export interface SuperheroPower {
  id: string;
  name: string;
  description: string;
  icon: string;
  prompt: string;
  color: string;
}

export type AppStatus = 'IDLE' | 'UPLOADING' | 'GENERATING' | 'RESULT';

export interface GenerationResult {
  imageUrl: string;
  prompt: string;
}
