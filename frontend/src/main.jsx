import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import './index.css';
import App from './App';

// Website hiện được khóa ở light mode; dọn thuộc tính còn sót lại khi Vite hot reload.
document.documentElement.removeAttribute('data-theme');
document.documentElement.setAttribute('data-bs-theme', 'light');
localStorage.removeItem('ebay-theme');

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <BrowserRouter>
            <App />
        </BrowserRouter>
    </React.StrictMode>
);
