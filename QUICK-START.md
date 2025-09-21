# 🚀 StepTwo Gallery Scraper - Quick Start Guide

## ⚡ 5-Minute Setup

### Step 1: Install the Extension
1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top-right)
3. Click "Load unpacked" and select this folder
4. Pin the extension by clicking the puzzle piece icon 🧩

### Step 2: Test on Sample Gallery
1. Start the development server: `npm run dev`
2. Navigate to: `http://localhost:3000/test-gallery.html`
3. Click the StepTwo extension icon
4. Try "Start Quick Scan" to see it in action!

## 🎯 Basic Usage

### Quick Scan (Recommended)
- **Click extension icon** → **"Start Quick Scan"**
- Automatically finds and downloads images from current page
- Works on most gallery websites out of the box

### Manual Selection
- **Click "Enable Manual Picker"** 
- Click on elements you want to scrape
- Visual overlays show what you're selecting
- Great for custom selections

### Advanced Features
- **Windowed Dashboard**: Full-featured interface for bulk operations
- **Site Profiles**: Pre-configured settings for popular sites
- **Export Options**: JSON, CSV, Excel, HTML reports
- **Batch Processing**: Handle multiple pages automatically

## 🌟 Works Great On

- **Photography Sites**: Unsplash, Pexels, Getty Images
- **Social Media**: Pinterest, Instagram, Reddit galleries  
- **E-commerce**: Product galleries, lookbooks
- **Art Platforms**: DeviantArt, Behance, ArtStation
- **Any Website**: Custom galleries and image collections

## 🛠️ For Developers

### Development Commands
```bash
npm run dev        # Start development server
npm test          # Run test suite (22 tests)
npm run validate  # Validate extension (21 checks)
npm run lint      # Check code quality
npm run package   # Create distribution package
```

### Testing Your Changes
1. Make changes to extension files
2. Go to `chrome://extensions/`
3. Click the refresh icon on StepTwo extension
4. Test on `localhost:3000` gallery pages

### Adding New Features
- **Content Scripts**: Add to `content/` directory
- **Background Logic**: Add to `background/` directory  
- **UI Components**: Add to `ui/` directory
- **Tests**: Add to `tests/unit/` or `tests/integration/`

## 🔧 Troubleshooting

### Extension Won't Load
- Check `chrome://extensions/` for error messages
- Run `npm run validate` to check for issues
- Ensure all files are present in the extension folder

### No Images Found
- Try manual picker mode for custom sites
- Check if site uses lazy loading (extension handles this)
- Some sites may block scraping - respect robots.txt

### Performance Issues  
- Reduce concurrent downloads in options
- Enable memory optimization in settings
- Use pagination handling for large galleries

## 📱 Chrome Extension Permissions

The extension requires these permissions:
- **activeTab**: Access current webpage content
- **storage**: Save settings and preferences  
- **downloads**: Save scraped images to your computer
- **scripting**: Inject content scripts for scraping

## 🎉 Ready to Scrape!

Your StepTwo Gallery Scraper is now ready for professional image collection. The extension handles modern websites automatically while giving you full control when needed.

**Start with the test gallery at `localhost:3000` to see all features in action!**

---
*For advanced features and customization, see the complete documentation in the repository.*