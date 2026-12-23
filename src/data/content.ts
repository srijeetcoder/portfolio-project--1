import configData from './portfolio.json';
import mediaData from './media.generated.json';
import { visuals, referencePreviews } from './visuals';
import type { MediaLibrary, PortfolioConfig, Project } from '../types';

export const portfolio: PortfolioConfig = configData;
export const mediaLibrary: MediaLibrary = mediaData;

export function mediaUrl(path: string) {
  // Deploy checkouts ship footage under public/videos/ and previews under
  // public/videos/previews/; map manifest paths onto those locations.
  const mapped = path
    .replace(/^\/videos\/papon-portfolio\//, '/videos/')
    .replace(/^\/previews\//, '/videos/previews/');
  return import.meta.env.BASE_URL + mapped.replace(/^\//, '');
}

export function durationLabel(duration: number | null) {
  if (duration === null) return '';
  const seconds = Math.floor(duration);
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

function enrichProject(item: MediaLibrary['projects'][number]): Project {
  const details = portfolio.projects[item.file] ?? {};
  const accentMap: Record<string, Project['accent']> = {
    'papon-portfolio/FIRST.mp4': 'white',
    'papon-portfolio/SECOND.mp4': 'blue',
    'papon-portfolio/THIRD.mp4': 'red',
    'papon-portfolio/FOURTH.mp4': 'amber',
    'papon-portfolio/FIFTH.mp4': 'green',
  };
  return {
    ...item,
    title: details.title || item.filename.replace(/\.[^.]+$/, ''),
    description: details.description || '',
    category: details.category || item.category,
    categoryId: details.category || item.categoryId,
    poster: details.poster || item.poster,
    posterSources: details.poster ? [] : item.posterSources,
    year: details.year,
    isPlaceholder: false,
    accent: accentMap[item.file] ?? 'purple',
  };
}

const placeholderImages = referencePreviews.map(visual => ({ ...visual, imageAspect: '16 / 9' }));

// Fallback shown only when no media has been generated yet: use the real
// SaaS edit titles/descriptions from portfolio.json so the gallery never
// displays placeholder copy.
const fallbackProjects = Object.values(portfolio.projects);

export const projects: Project[] = mediaLibrary.projects.length
  ? mediaLibrary.projects.map(enrichProject)
  : fallbackProjects.map((details, index) => ({
      id: 'placeholder-' + index,
      file: '',
      filename: '',
      sources: [],
      width: null,
      height: null,
      duration: null,
      category: details.category || 'Video edit',
      categoryId: 'placeholder',
      fingerprint: '',
      title: details.title || 'Video edit',
      description: details.description || '',
      isPlaceholder: true,
      ...placeholderImages[index % placeholderImages.length],
    }));

export const showreel: Project = mediaLibrary.showreel
  ? { ...enrichProject(mediaLibrary.showreel), title: 'Showreel', description: '', category: 'Showreel', categoryId: 'showreel', accent: 'white' }
  : mediaLibrary.projects.length ? { ...enrichProject(mediaLibrary.projects[0]), id: 'showreel-' + mediaLibrary.projects[0].id,
      category: 'Featured edit', description: '', accent: 'white' }
  : {
      id: 'showreel-placeholder',
      file: '',
      filename: '',
      sources: [],
      poster: visuals.hero,
      width: null,
      height: null,
      duration: null,
      category: 'Showreel',
      categoryId: 'showreel',
      fingerprint: '',
      title: 'Showreel',
      description: '',
      isPlaceholder: true,
      accent: 'white',
    };
