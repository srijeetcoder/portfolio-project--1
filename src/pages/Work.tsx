import { Suspense, lazy, useCallback, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { Hero } from '../components/Hero';
import { ProjectGallery } from '../components/ProjectGallery';
import { Showreel } from '../components/Showreel';
import { Testimonials } from '../components/Testimonials';
import { Contact } from '../components/Contact';
import { ReferenceBackdrop } from '../components/ReferenceBackdrop';
import type { Project } from '../types';

const VideoPlayer = lazy(() => import('../components/VideoPlayer'));

export function Work() {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const openPlayer = useCallback((project: Project) => setSelectedProject(project), []);
  const closePlayer = useCallback(() => setSelectedProject(null), []);

  return (
    <>
      <Hero onPlay={openPlayer} />
      <ProjectGallery onPlay={openPlayer} playerOpen={selectedProject !== null} />
      <Showreel onPlay={openPlayer} />
      <div className="f-kw closing-region">
        <div className="f-kw-bg"><ReferenceBackdrop kind="closing" /></div>
        <Testimonials />
        <Contact />
      </div>
      {selectedProject && (
        <Suspense fallback={
          <div className="player-loading" role="status" data-loader-active="true">
            <LoaderCircle className="loading-spinner" size={22} aria-hidden="true" />
            Opening player...
          </div>
        }>
          <VideoPlayer project={selectedProject} onClose={closePlayer} />
        </Suspense>
      )}
    </>
  );
}