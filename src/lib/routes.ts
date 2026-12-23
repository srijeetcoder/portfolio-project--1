export type Route = 'home' | 'work' | 'services' | 'about' | 'contact';
export const routes: { id: Route; label: string; href: string }[] = [
  { id: 'home', label: 'Home', href: '#/' },
  { id: 'work', label: 'Work', href: '#/work' },
  { id: 'services', label: 'Services', href: '#/services' },
  { id: 'about', label: 'About', href: '#/about' },
  { id: 'contact', label: 'Contact', href: '#/contact' },
];
