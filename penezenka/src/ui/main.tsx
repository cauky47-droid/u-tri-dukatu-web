import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import './ui.css';
import { render } from 'preact';
import { App } from './app';
render(<App />, document.getElementById('app')!);
