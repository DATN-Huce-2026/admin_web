export interface Exercise {
  id: number;
  code: string;
  name: string;
  description: string | null;
  guide_url: string | null;
  guide_image_url: string | null;
  guide_video_url: string | null;
  common_errors: Record<string, string>;
  created_at: string;
}

export interface ExerciseCreateRequest {
  code: string;
  name: string;
  description?: string | null;
  guide_url?: string | null;
  common_errors?: Record<string, string>;
}

export interface ExerciseUpdateRequest {
  code?: string;
  name?: string;
  description?: string | null;
  guide_url?: string | null;
  common_errors?: Record<string, string>;
}

export interface ListExercisesParams {
  skip?: number;
  limit?: number;
}

