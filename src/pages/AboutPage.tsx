import { About } from '../components/About';
import { ReferenceBackdrop } from '../components/ReferenceBackdrop';

export function AboutPage() {
  return (
    <>
      <About />
      <div className="f-kw closing-region">
        <div className="f-kw-bg"><ReferenceBackdrop kind="closing" /></div>
      </div>
    </>
  );
}