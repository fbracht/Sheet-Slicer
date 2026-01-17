/**
 * Sprite Sheet Slicer
 * A tool to slice sprite sheets into individual frames
 */

class SpriteSheetSlicer {
    constructor() {
        // DOM Elements
        this.uploadSection = document.getElementById('uploadSection');
        this.uploadZone = document.getElementById('uploadZone');
        this.fileInput = document.getElementById('fileInput');
        this.previewSection = document.getElementById('previewSection');
        this.previewImage = document.getElementById('previewImage');
        this.previewWrapper = document.getElementById('previewWrapper');
        this.gridOverlay = document.getElementById('gridOverlay');
        this.imageInfo = document.getElementById('imageInfo');
        this.controlsSection = document.getElementById('controlsSection');
        this.columnsInput = document.getElementById('columnsInput');
        this.rowsInput = document.getElementById('rowsInput');
        this.sliceInfo = document.getElementById('sliceInfo');
        this.sliceSize = document.getElementById('sliceSize');
        this.sliceBtn = document.getElementById('sliceBtn');
        this.changeImageBtn = document.getElementById('changeImageBtn');
        this.processingOverlay = document.getElementById('processingOverlay');

        // State
        this.currentImage = null;
        this.currentFileName = '';
        this.imageWidth = 0;
        this.imageHeight = 0;

        this.init();
    }

    init() {
        this.bindEvents();
    }

    bindEvents() {
        // Upload zone click
        this.uploadZone.addEventListener('click', () => this.fileInput.click());
        
        // File input change
        this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
        
        // Drag and drop
        this.uploadZone.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.uploadZone.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        this.uploadZone.addEventListener('drop', (e) => this.handleDrop(e));
        
        // Change image button
        this.changeImageBtn.addEventListener('click', () => this.resetUpload());
        
        // Number input buttons
        document.querySelectorAll('.num-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleNumberButton(e));
        });
        
        // Number inputs change
        this.columnsInput.addEventListener('input', () => this.updateUI());
        this.rowsInput.addEventListener('input', () => this.updateUI());
        
        // Slice button
        this.sliceBtn.addEventListener('click', () => this.sliceImage());
    }

    handleDragOver(e) {
        e.preventDefault();
        e.stopPropagation();
        this.uploadZone.classList.add('drag-over');
    }

    handleDragLeave(e) {
        e.preventDefault();
        e.stopPropagation();
        this.uploadZone.classList.remove('drag-over');
    }

    handleDrop(e) {
        e.preventDefault();
        e.stopPropagation();
        this.uploadZone.classList.remove('drag-over');
        
        const files = e.dataTransfer.files;
        if (files.length > 0 && files[0].type.startsWith('image/')) {
            this.loadImage(files[0]);
        }
    }

    handleFileSelect(e) {
        const file = e.target.files[0];
        if (file) {
            this.loadImage(file);
        }
    }

    loadImage(file) {
        this.currentFileName = file.name.replace(/\.[^/.]+$/, ''); // Remove extension
        
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                this.currentImage = img;
                this.imageWidth = img.naturalWidth;
                this.imageHeight = img.naturalHeight;
                this.showPreview(e.target.result);
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    showPreview(dataUrl) {
        this.previewImage.src = dataUrl;
        this.uploadSection.classList.add('hidden');
        this.previewSection.classList.remove('hidden');
        this.controlsSection.classList.remove('hidden');
        
        // Update image info
        this.imageInfo.textContent = `${this.imageWidth} × ${this.imageHeight} pixels`;
        
        // Wait for image to render, then update grid
        requestAnimationFrame(() => {
            this.updateUI();
        });
    }

    resetUpload() {
        this.currentImage = null;
        this.currentFileName = '';
        this.fileInput.value = '';
        this.uploadSection.classList.remove('hidden');
        this.previewSection.classList.add('hidden');
        this.controlsSection.classList.add('hidden');
        this.gridOverlay.innerHTML = '';
    }

    handleNumberButton(e) {
        const action = e.currentTarget.dataset.action;
        const targetId = e.currentTarget.dataset.target;
        const input = document.getElementById(targetId);
        let value = parseInt(input.value) || 1;
        
        if (action === 'increase') {
            value = Math.min(value + 1, 100);
        } else {
            value = Math.max(value - 1, 1);
        }
        
        input.value = value;
        this.updateUI();
    }

    getColumns() {
        return Math.max(1, Math.min(100, parseInt(this.columnsInput.value) || 1));
    }

    getRows() {
        return Math.max(1, Math.min(100, parseInt(this.rowsInput.value) || 1));
    }

    updateUI() {
        const cols = this.getColumns();
        const rows = this.getRows();
        const totalSlices = cols * rows;
        
        // Update button text
        this.sliceBtn.querySelector('.btn-text-content').textContent = `Slice in ${cols}×${rows}`;
        
        // Update slice info
        this.sliceInfo.querySelector('.slice-count').textContent = 
            `${totalSlices} slice${totalSlices > 1 ? 's' : ''}`;
        
        if (this.imageWidth && this.imageHeight) {
            const sliceWidth = Math.floor(this.imageWidth / cols);
            const sliceHeight = Math.floor(this.imageHeight / rows);
            this.sliceSize.textContent = `Each slice: ${sliceWidth} × ${sliceHeight} pixels`;
        }
        
        // Update grid overlay
        this.updateGridOverlay(cols, rows);
    }

    updateGridOverlay(cols, rows) {
        this.gridOverlay.innerHTML = '';
        
        // Set grid template
        this.gridOverlay.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
        this.gridOverlay.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
        
        // Create grid cells
        const totalCells = cols * rows;
        for (let i = 0; i < totalCells; i++) {
            const cell = document.createElement('div');
            cell.className = 'grid-cell';
            this.gridOverlay.appendChild(cell);
        }
    }

    async sliceImage() {
        if (!this.currentImage) return;
        
        const cols = this.getColumns();
        const rows = this.getRows();
        
        // Show processing overlay
        this.processingOverlay.classList.remove('hidden');
        
        try {
            // Allow UI to update
            await this.delay(100);
            
            const slices = await this.createSlices(cols, rows);
            await this.downloadAsZip(slices);
        } catch (error) {
            console.error('Error slicing image:', error);
            alert('An error occurred while slicing the image. Please try again.');
        } finally {
            this.processingOverlay.classList.add('hidden');
        }
    }

    async createSlices(cols, rows) {
        const slices = [];
        const sliceWidth = Math.floor(this.imageWidth / cols);
        const sliceHeight = Math.floor(this.imageHeight / rows);
        
        // Calculate the number of digits needed for padding
        const totalSlices = cols * rows;
        const padLength = String(totalSlices).length;
        
        let index = 1;
        
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const canvas = document.createElement('canvas');
                canvas.width = sliceWidth;
                canvas.height = sliceHeight;
                
                const ctx = canvas.getContext('2d');
                ctx.drawImage(
                    this.currentImage,
                    col * sliceWidth,
                    row * sliceHeight,
                    sliceWidth,
                    sliceHeight,
                    0,
                    0,
                    sliceWidth,
                    sliceHeight
                );
                
                // Convert to blob
                const blob = await this.canvasToBlob(canvas);
                const paddedIndex = String(index).padStart(padLength, '0');
                
                slices.push({
                    name: `${paddedIndex}.png`,
                    blob: blob
                });
                
                index++;
            }
        }
        
        return slices;
    }

    canvasToBlob(canvas) {
        return new Promise((resolve) => {
            canvas.toBlob((blob) => {
                resolve(blob);
            }, 'image/png');
        });
    }

    async downloadAsZip(slices) {
        const zip = new JSZip();
        
        // Add each slice to the zip
        for (const slice of slices) {
            zip.file(slice.name, slice.blob);
        }
        
        // Generate the zip file
        const content = await zip.generateAsync({ type: 'blob' });
        
        // Create download link
        const url = URL.createObjectURL(content);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${this.currentFileName}.zip`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Initialize the app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new SpriteSheetSlicer();
});
