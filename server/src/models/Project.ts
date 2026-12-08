import mongoose, { Schema, Document } from 'mongoose';

export interface ICharacter {
  id: string;
  name: string;
  image?: { url: string; width: number; height: number };
  biography?: string;
  appearance?: string;
  psychology?: string;
  backstory?: string;
  stats?: string;
  graphPosition?: { x: number; y: number };
}

export interface ICharacterRelation {
  id: string;
  sourceId: string;
  targetId: string;
  sourceHandle?: string;
  targetHandle?: string;
  type: 'familia' | 'romance' | 'enemistad' | 'aliado' | 'mentor';
  label?: string;
  description?: string;
}

export interface INodeData {
  title?: string;
  content?: string;
  sceneAction?: string;
  stats?: string;
  image?: { url: string; width: number; height: number };
  color?: string;
  categoryTags?: string[];
  characterTags?: string[];
  chapterId?: string;
  inkContent?: string;
  [key: string]: unknown;
}

export interface INode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: INodeData;
}

export interface IEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  label?: string;
  type?: 'normal' | 'causa' | 'conflicto';
}

export interface IBeat {
  id: string;
  description: string;
  linkedNodes: string[];
}

export interface IChapter {
  chapterId: string;
  beats: IBeat[];
  manuscriptContent?: string;
}

export interface ICanvasBackground {
  variant: 'dots' | 'lines' | 'cross';
  imageUrl?: string;
  imageOpacity?: number;
}

export interface IProject extends Document {
  authorId: mongoose.Types.ObjectId; // Ref to User._id
  metadata: {
    projectId: string;
    title: string;
    createdAt: Date;
    lastModified: Date;
  };
  characters: ICharacter[];
  characterRelations: ICharacterRelation[];
  canvas: {
    viewport: { x: number; y: number; zoom: number };
    nodes: INode[];
    edges: IEdge[];
    background?: ICanvasBackground;
  };
  chapterManager: {
    chapters: IChapter[];
  };
}

// Schemas
const CharacterSchema = new Schema<ICharacter>({
  id: { type: String, required: true },
  name: { type: String, required: true },
  image: {
    url: String,
    width: Number,
    height: Number
  },
  biography: { type: String },
  appearance: { type: String },
  psychology: { type: String },
  backstory: { type: String },
  stats: { type: String },
  graphPosition: {
    x: Number,
    y: Number
  }
}, { _id: false });

const CharacterRelationSchema = new Schema<ICharacterRelation>({
  id: { type: String, required: true },
  sourceId: { type: String, required: true },
  targetId: { type: String, required: true },
  sourceHandle: { type: String },
  targetHandle: { type: String },
  type: { type: String, enum: ['familia', 'romance', 'enemistad', 'aliado', 'mentor'] },
  label: { type: String },
  description: { type: String }
}, { _id: false });

const NodeSchema = new Schema<INode>({
  id: { type: String, required: true },
  type: { type: String, required: true },
  position: {
    x: { type: Number, required: true },
    y: { type: Number, required: true }
  },
  data: {
    title: String,
    content: String,
    sceneAction: String,
    stats: String,
    image: { url: String, width: Number, height: Number },
    color: String,
    characterTags: [String],
    categoryTags: [String],
    chapterId: String,
    inkContent: String
  }
}, { _id: false });

const EdgeSchema = new Schema<IEdge>({
  id: { type: String, required: true },
  source: { type: String, required: true },
  target: { type: String, required: true },
  sourceHandle: String,
  targetHandle: String,
  label: String,
  type: { type: String, enum: ['normal', 'causa', 'conflicto'] }
}, { _id: false });

const BeatSchema = new Schema<IBeat>({
  id: { type: String, required: true },
  description: String,
  linkedNodes: [String]
}, { _id: false });

const ChapterSchema = new Schema<IChapter>({
  chapterId: { type: String, required: true },
  beats: [BeatSchema],
  manuscriptContent: { type: String }
}, { _id: false });

const ProjectSchema = new Schema<IProject>({
  authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  metadata: {
    projectId: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
    lastModified: { type: Date, default: Date.now }
  },
  characters: [CharacterSchema],
  characterRelations: [CharacterRelationSchema],
  canvas: {
    viewport: {
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 },
      zoom: { type: Number, default: 1 }
    },
    nodes: [NodeSchema],
    edges: [EdgeSchema],
    background: {
      variant: { type: String, enum: ['dots', 'lines', 'cross'], default: 'dots' },
      imageUrl: { type: String },
      imageOpacity: { type: Number, min: 0, max: 1, default: 0.4 }
    }
  },
  chapterManager: {
    chapters: [ChapterSchema]
  }
}, { timestamps: false });

export default mongoose.model<IProject>('Project', ProjectSchema);
