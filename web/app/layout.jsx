import './styles.css';

export const metadata = {
  title: 'The Real Podcast Network | Real Talk with Brandon',
  description: 'The Real Podcast Network: real stories, real voices, and meaningful conversations. Apply to be a guest on Real Talk with Brandon.',
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}