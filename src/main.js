import './style.css';
import './rooms.css';
import './daily.css';
import './now.css';
import { App } from './app.js';
const boot = async () => { await Promise.race([document.fonts.load('400 60px "Dela Gothic One"', '0Aa'), new Promise(r => setTimeout(r, 1500))]); window.archive = new App(); };
boot();
