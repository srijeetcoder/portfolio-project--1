import { About } from '../components/About';
import { ReferenceBackdrop } from '../components/ReferenceBackdrop';
import { Services } from '../components/Services';

export function ServicesPage() {
  return (
    <>
      <About />
      <div className="f-kw closing-region">
        <div className="f-kw-bg"><ReferenceBackdrop kind="closing" /></div>
        <Services />
      </div>
    </>
  );
}