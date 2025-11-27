/**
 * Markdown to PDF - Main Script
 */

// DOM Elements
const editor = document.getElementById('editor');
const preview = document.getElementById('preview');
const lineNumbers = document.getElementById('lineNumbers');
const docNameInput = document.getElementById('docName');
const downloadBtn = document.getElementById('downloadBtn');
const newDocBtn = document.getElementById('newDocBtn');

// Configure marked.js
marked.setOptions({
    highlight: function(code, lang) {
        if (lang && hljs.getLanguage(lang)) {
            try {
                return hljs.highlight(code, { language: lang }).value;
            } catch (err) {
                console.error('Highlight error:', err);
            }
        }
        return hljs.highlightAuto(code).value;
    },
    breaks: true,
    gfm: true
});

/**
 * Update line numbers based on editor content
 */
function updateLineNumbers() {
    const lines = editor.value.split('\n');
    const lineCount = lines.length;
    
    let numbersHTML = '';
    for (let i = 1; i <= lineCount; i++) {
        numbersHTML += `<span>${i}</span>`;
    }
    
    lineNumbers.innerHTML = numbersHTML;
}

/**
 * Render markdown to preview
 */
function renderPreview() {
    const markdown = editor.value;
    const html = marked.parse(markdown);
    preview.innerHTML = html;
}

/**
 * Sync scroll position between editor and line numbers
 */
function syncScroll() {
    lineNumbers.scrollTop = editor.scrollTop;
}

/**
 * Download PDF
 */
async function downloadPDF() {
    const docName = docNameInput.value.trim() || 'document';
    const filename = `${docName}.pdf`;
    
    // Create a clone of the preview for PDF generation
    const element = preview.cloneNode(true);
    
    // PDF options
    const opt = {
        margin: [15, 15, 15, 15],
        filename: filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { 
            scale: 2,
            useCORS: true,
            letterRendering: true
        },
        jsPDF: { 
            unit: 'mm', 
            format: 'a4', 
            orientation: 'portrait' 
        },
        pagebreak: { mode: 'avoid-all' }
    };
    
    // Show loading state
    const originalText = downloadBtn.innerHTML;
    downloadBtn.innerHTML = `
        <svg class="spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
        </svg>
        Generating...
    `;
    downloadBtn.disabled = true;
    
    try {
        await html2pdf().set(opt).from(element).save();
    } catch (error) {
        console.error('PDF generation error:', error);
        alert('Failed to generate PDF. Please try again.');
    } finally {
        // Restore button state
        downloadBtn.innerHTML = originalText;
        downloadBtn.disabled = false;
    }
}

/**
 * Clear editor and start new document
 */
function newDocument() {
    if (editor.value.trim() && !confirm('Clear the editor and start a new document?')) {
        return;
    }
    
    editor.value = '# New Document\n\nStart typing your markdown here...';
    docNameInput.value = 'Untitled';
    updateLineNumbers();
    renderPreview();
    editor.focus();
}

/**
 * Handle file drop
 */
function handleFileDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    
    const files = e.dataTransfer.files;
    if (files.length === 0) return;
    
    const file = files[0];
    if (!file.name.endsWith('.md') && !file.name.endsWith('.markdown') && !file.name.endsWith('.txt')) {
        alert('Please drop a Markdown (.md) or text (.txt) file.');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(event) {
        editor.value = event.target.result;
        
        // Set document name from filename (without extension)
        const name = file.name.replace(/\.(md|markdown|txt)$/, '');
        docNameInput.value = name;
        
        updateLineNumbers();
        renderPreview();
    };
    reader.readAsText(file);
}

/**
 * Prevent default drag behavior
 */
function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

/**
 * Handle keyboard shortcuts
 */
function handleKeyboard(e) {
    // Ctrl/Cmd + S - Download PDF
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        downloadPDF();
    }
    
    // Tab - Insert 4 spaces
    if (e.key === 'Tab') {
        e.preventDefault();
        const start = editor.selectionStart;
        const end = editor.selectionEnd;
        
        editor.value = editor.value.substring(0, start) + '    ' + editor.value.substring(end);
        editor.selectionStart = editor.selectionEnd = start + 4;
        
        updateLineNumbers();
        renderPreview();
    }
}

/**
 * Debounce function for performance
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Debounced render for better performance
const debouncedRender = debounce(renderPreview, 150);

// Event Listeners
editor.addEventListener('input', () => {
    updateLineNumbers();
    debouncedRender();
});

editor.addEventListener('scroll', syncScroll);
editor.addEventListener('keydown', handleKeyboard);

downloadBtn.addEventListener('click', downloadPDF);
newDocBtn.addEventListener('click', newDocument);

// Drag and drop events
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    editor.addEventListener(eventName, preventDefaults);
});

editor.addEventListener('drop', handleFileDrop);

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    updateLineNumbers();
    renderPreview();
    
    // Add spinning animation style
    const style = document.createElement('style');
    style.textContent = `
        @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }
        .spin {
            animation: spin 1s linear infinite;
        }
    `;
    document.head.appendChild(style);
});

