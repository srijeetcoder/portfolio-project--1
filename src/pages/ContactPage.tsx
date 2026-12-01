import { Contact } from '../components/Contact';
import { Testimonials } from '../components/Testimonials';
import { ReferenceBackdrop } from '../components/ReferenceBackdrop';

export function ContactPage() {
  return (
    <>
      <div className="f-kw closing-region">
        <div className="f-kw-bg"><ReferenceBackdrop kind="closing" /></div>
        <Testimonials />
        <Contact />
      </div>
    </>
  );
}