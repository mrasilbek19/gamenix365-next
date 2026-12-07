export type SupportKind = 'FAQ' | 'NOTICE' | 'INQUIRY';

export interface SupportEntry {
	_id: string;
	title: string;
	content: string;
	published: boolean;
	reply?: string;
	createdAt: string | null;
}
