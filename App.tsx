import React, { useState, useEffect } from 'react';
import { DateRangePicker } from './components/DateRangePicker';
import { LanguageToggle } from './components/LanguageToggle';
import { ThemeToggle } from './components/ThemeToggle';
import { NewsCard } from './components/NewsCard';
import { ProgressBar } from './components/ProgressBar';
import { generateESGReport } from './services/geminiService';
import { ESGNewsItem, GenerationState, Language, DateRange, Theme, ViewMode, SortBy } from './types';
import { Search, Copy, Check, Sparkles, LayoutGrid, List, FileText, Leaf, Globe, Scale, Users, Landmark, Star, SortAsc, SortDesc, Heart } from 'lucide-react';

const App: React.FC = () => {
  const getLast7DaysRange = () => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 7);
    
    return {
      startDate: start.toISOString().split('T')[0],
      endDate: end.toISOString().split('T')[0]
    };
  };

  const [dateRange, setDateRange] = useState<DateRange>(getLast7DaysRange());
  const [keywords, setKeywords] = useState<string>('');
  const [newsCount, setNewsCount] = useState<number>(8);
  const [news, setNews] = useState<ESGNewsItem[]>([]);
  const [language, setLanguage] = useState<Language>('ZH');
  const [theme, setTheme] = useState<Theme>('light');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [sortBy, setSortBy] = useState<SortBy>('category'); // New state for sorting
  const [state, setState] = useState<GenerationState>({
    isGenerating: false,
    progress: 0,
    currentAction: '',
  });
  const [copied, setCopied] = useState(false);
  const [favoriteNewsIds, setFavoriteNewsIds] = useState<Set<string>>(new Set());
  const [showFavorites, setShowFavorites] = useState(false); // New state to filter by favorites


  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Load favorites from localStorage on component mount
  useEffect(() => {
    const storedFavorites = localStorage.getItem('esg-favorite-news');
    if (storedFavorites) {
      try {
        setFavoriteNewsIds(new Set(JSON.parse(storedFavorites)));
      } catch (e) {
        console.error("Failed to parse stored favorites:", e);
        localStorage.removeItem('esg-favorite-news'); // Clear corrupted data
      }
    }
  }, []);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const handleGenerate = async () => {
    setState({ isGenerating: true, progress: 0, currentAction: 'Initializing search protocols...' });
    setNews([]);
    setShowFavorites(false); // Reset to show all news when generating new report
    
    try {
      const data = await generateESGReport(
        dateRange.startDate,
        dateRange.endDate,
        keywords,
        newsCount,
        (progress, action) => {
          setState(prev => ({ ...prev, progress, currentAction: action }));
        }
      );
      setNews(data);
      setState(prev => ({ ...prev, isGenerating: false }));
    } catch (error) {
      console.error(error);
      setState({ 
        isGenerating: false, 
        progress: 0, 
        currentAction: '', 
        error: "Unable to complete request. Please try again." 
      });
    }
  };

  const handleToggleFavorite = (item: ESGNewsItem) => {
    setFavoriteNewsIds(prev => {
      const newFavorites = new Set(prev);
      if (newFavorites.has(item.id)) {
        newFavorites.delete(item.id);
      } else {
        newFavorites.add(item.id);
      }
      localStorage.setItem('esg-favorite-news', JSON.stringify(Array.from(newFavorites)));
      return newFavorites;
    });
  };

  const copyNotionMarkdown = () => {
    let markdown = `# 🌍 Global ESG Insight (${dateRange.startDate} - ${dateRange.endDate})\n\n`;
    
    // Filter news if showFavorites is true
    const relevantNews = showFavorites ? news.filter(item => favoriteNewsIds.has(item.id)) : news;

    // Use the same displaySections logic for consistent output
    let sectionsToCopy: { categoryName: string; items: ESGNewsItem[] }[] = [];
    if (sortBy === 'category') {
      const groups = relevantNews.reduce((acc, item) => {
        (acc[item.category] = acc[item.category] || []).push(item);
        return acc;
      }, {} as Record<string, ESGNewsItem[]>);
      sectionsToCopy = Object.entries(groups).map(([categoryName, items]) => ({
        categoryName,
        items: items.sort((a, b) => b.relevance_score - a.relevance_score)
      }));
    } else { // sortBy === 'importance'
      const sortedFlatNews = [...relevantNews].sort((a, b) => b.relevance_score - a.relevance_score);
      sectionsToCopy = [{
        categoryName: language === 'ZH' ? '依重要性排列' : 'By Importance',
        items: sortedFlatNews
      }];
    }

    sectionsToCopy.forEach(section => {
      markdown += `## ${section.categoryName}\n\n`;
      section.items.forEach(item => {
        const title = language === 'ZH' ? item.title_zh : item.title_en;
        const summary = language === 'ZH' ? item.summary_zh : item.summary_en;
        
        markdown += `### ${title}\n`;
        markdown += `* **Date:** ${item.date}\n`;
        markdown += `* **Source:** [${item.source}](${item.url})\n`;
        markdown += `* **Importance:** ${item.relevance_score}%\n`; // Add importance score
        markdown += `* **Summary:** ${summary}\n\n`;
      });
      markdown += `---\n\n`;
    });

    navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const exportToWord = () => {
    // Filter news if showFavorites is true
    const relevantNews = showFavorites ? news.filter(item => favoriteNewsIds.has(item.id)) : news;

    // Use the same displaySections logic for consistent output
    let sectionsToExport: { categoryName: string; items: ESGNewsItem[] }[] = [];
    if (sortBy === 'category') {
      const groups = relevantNews.reduce((acc, item) => {
        (acc[item.category] = acc[item.category] || []).push(item);
        return acc;
      }, {} as Record<string, ESGNewsItem[]>);
      sectionsToExport = Object.entries(groups).map(([categoryName, items]) => ({
        categoryName,
        items: items.sort((a, b) => b.relevance_score - a.relevance_score)
      }));
    } else { // sortBy === 'importance'
      const sortedFlatNews = [...relevantNews].sort((a, b) => b.relevance_score - a.relevance_score);
      sectionsToExport = [{
        categoryName: language === 'ZH' ? '依重要性排列' : 'By Importance',
        items: sortedFlatNews
      }];
    }

    let contentHTML = `
      <h1 style="font-family: Arial, sans-serif; color: #1a365d;">Global ESG Insight</h1>
      <p style="font-family: Arial, sans-serif;"><strong>Date Range:</strong> ${dateRange.startDate} to ${dateRange.endDate}</p>
      <hr/>
    `;

    sectionsToExport.forEach(section => {
      contentHTML += `<h2 style="font-family: Arial, sans-serif; color: #2c5282; margin-top: 20px;">${section.categoryName}</h2>`;
      section.items.forEach(item => {
        const title = language === 'ZH' ? item.title_zh : item.title_en;
        const summary = language === 'ZH' ? item.summary_zh : item.summary_en;
        
        contentHTML += `
          <div style="margin-bottom: 20px; padding: 10px; border-bottom: 1px solid #eee;">
            <h3 style="font-family: Arial, sans-serif; color: #2d3748; margin-bottom: 5px;">${title}</h3>
            <p style="font-family: Arial, sans-serif; font-size: 12px; color: #718096; margin: 0 0 10px 0;">
              <strong>Date:</strong> ${item.date} | <strong>Source:</strong> <a href="${item.url}">${item.source}</a> | <strong>Importance:</strong> ${item.relevance_score}%
            </p>
            <p style="font-family: Arial, sans-serif; color: #4a5568; line-height: 1.5;">${summary}</p>
          </div>
        `;
      });
    });

    const header = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>ESG Report</title></head><body>`;
    const footer = "</body></html>";
    const sourceHTML = header + contentHTML + footer;

    const source = 'data:application/vnd.ms-word;charset=utf-8,' + encodeURIComponent(sourceHTML);
    const fileDownload = document.createElement("a");
    document.body.appendChild(fileDownload);
    fileDownload.href = source;
    fileDownload.download = `ESG_Report_${dateRange.startDate}.doc`;
    fileDownload.click();
    document.body.removeChild(fileDownload);
  };

  const getCategoryIcon = (category: string) => {
    if (category.includes('Taiwan')) return <Landmark className="w-5 h-5 text-teal-600 dark:text-teal-400" />;
    if (category.includes('Environment')) return <Leaf className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
    if (category.includes('Social')) return <Users className="w-5 h-5 text-rose-600 dark:text-rose-400" />;
    if (category.includes('Governance')) return <Scale className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />;
    return <Globe className="w-5 h-5 text-blue-600 dark:text-blue-400" />;
  };

  // Filter news based on showFavorites state
  const displayedNews = showFavorites ? news.filter(item => favoriteNewsIds.has(item.id)) : news;

  // Logic to prepare news for display based on sortBy state
  let displaySections: { categoryName: string; items: ESGNewsItem[] }[] = [];

  if (sortBy === 'category') {
    const groups = displayedNews.reduce((acc, item) => {
      (acc[item.category] = acc[item.category] || []).push(item);
      return acc;
    }, {} as Record<string, ESGNewsItem[]>);

    // Sort items within each category by relevance_score
    displaySections = Object.entries(groups).map(([categoryName, items]) => ({
      categoryName,
      items: items.sort((a, b) => b.relevance_score - a.relevance_score)
    }));
  } else { // sortBy === 'importance'
    const sortedFlatNews = [...displayedNews].sort((a, b) => b.relevance_score - a.relevance_score);
    displaySections = [{
      categoryName: language === 'ZH' ? '依重要性排列' : 'By Importance',
      items: sortedFlatNews
    }];
  }


  return (
    <div className={`min-h-screen font-sans transition-colors duration-500 relative overflow-x-hidden
      bg-[#FDFCF8] text-slate-800
      dark:bg-[#121212] dark:text-slate-100`}>
      
      {/* Vibrant Pop Ambient Background */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[700px] h-[700px] bg-amber-300/30 rounded-full mix-blend-multiply filter blur-[80px] opacity-70 animate-blob dark:bg-amber-600/20 dark:mix-blend-screen"></div>
        <div className="absolute top-[30%] right-[-10%] w-[600px] h-[600px] bg-rose-300/30 rounded-full mix-blend-multiply filter blur-[80px] opacity-70 animate-blob animation-delay-2000 dark:bg-rose-600/20 dark:mix-blend-screen"></div>
        <div className="absolute -bottom-20 left-[20%] w-[600px] h-[600px] bg-teal-200/30 rounded-full mix-blend-multiply filter blur-[80px] opacity-70 animate-blob animation-delay-4000 dark:bg-teal-600/20 dark:mix-blend-screen"></div>
      </div>

      {/* Glass Navbar */}
      <nav className={`fixed top-0 inset-x-0 z-50 h-20 flex items-center transition-all duration-500
        backdrop-blur-xl bg-white/70 border-b border-white/20 shadow-sm
        dark:bg-black/50 dark:border-white/5`}>
        <div className="max-w-7xl mx-auto w-full px-6 flex justify-between items-center">
          <div className="flex items-center space-x-3 group cursor-pointer">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-400 via-orange-500 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-orange-500/30 transition-transform group-hover:rotate-6 group-hover:scale-110">
              <Sparkles className="w-6 h-6" />
            </div>
            <span className="font-extrabold tracking-tight text-2xl bg-clip-text text-transparent bg-gradient-to-r from-slate-800 to-slate-600 dark:from-white dark:to-slate-300">
              ESG Insight
            </span>
          </div>
          
          <div className="flex items-center space-x-4">
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
        </div>
      </nav>

      <main className="pt-36 pb-24 max-w-6xl mx-auto px-6">
        
        {/* Header Section */}
        <div className="text-center mb-16 animate-fade-in">
          <h1 className="text-5xl md:text-7xl font-black tracking-tight mb-6 text-slate-900 dark:text-white drop-shadow-sm">
            Global ESG <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 dark:from-amber-400 dark:via-orange-400 dark:to-rose-400">Intelligence</span>
          </h1>
          <p className="text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed font-medium">
            Curated analysis of regulations, corporate strategy, and sustainability trends.
          </p>
        </div>

        {/* Control Island - Vibrant Pop Style */}
        <div className={`rounded-[2.5rem] p-10 mb-16 transition-all duration-500 animate-fade-in
          backdrop-blur-2xl border border-white/60 shadow-[0_20px_40px_-10px_rgba(251,146,60,0.15)]
          bg-white/60
          dark:bg-gray-900/40 dark:border-white/10 dark:shadow-black/20`}
          style={{ animationDelay: '0.1s' }}>
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
            
            {/* Date Range */}
            <div className="lg:col-span-12 xl:col-span-5">
              <DateRangePicker 
                value={dateRange} 
                onChange={setDateRange} 
                disabled={state.isGenerating} 
              />
            </div>
            
            {/* Keywords */}
            <div className="lg:col-span-8 xl:col-span-4 space-y-4">
              <div>
                <label className="block text-sm font-bold mb-2 ml-1 text-slate-700 dark:text-slate-200 uppercase tracking-wider text-xs">
                  Focus Topics
                </label>
                <div className="relative group">
                  <input
                    type="text"
                    placeholder="e.g. Carbon Fees, Supply Chain"
                    className={`w-full h-14 pl-12 pr-4 rounded-2xl text-lg font-medium transition-all outline-none border-2 border-transparent
                      bg-white/80 backdrop-blur-md placeholder-slate-400 text-slate-900 
                      focus:bg-white focus:border-amber-400 focus:shadow-xl focus:shadow-amber-500/10
                      dark:bg-black/30 dark:text-white dark:placeholder-gray-500 dark:focus:bg-black/50 dark:focus:border-amber-500/50`}
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    disabled={state.isGenerating}
                  />
                  <Search className="absolute left-4 top-4 w-6 h-6 text-slate-400 group-focus-within:text-amber-500 transition-colors" />
                </div>
              </div>

              {/* News Count Slider */}
              <div>
                <div className="flex justify-between items-center mb-2 ml-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                    Output Quantity
                  </label>
                  <span className="text-sm font-bold text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 rounded-lg">
                    {newsCount} Items
                  </span>
                </div>
                <input
                  type="range"
                  min="4"
                  max="20"
                  step="2"
                  value={newsCount}
                  onChange={(e) => setNewsCount(Number(e.target.value))}
                  disabled={state.isGenerating}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700 accent-amber-500 hover:accent-amber-400"
                />
              </div>
            </div>

            {/* Action Button */}
            <div className="lg:col-span-4 xl:col-span-3">
              <button
                onClick={handleGenerate}
                disabled={state.isGenerating}
                className={`w-full h-16 rounded-[2rem] font-bold text-xl text-white transition-all transform active:scale-95 focus:outline-none focus:ring-4 focus:ring-amber-500/30
                  ${state.isGenerating 
                    ? 'bg-slate-400 cursor-not-allowed opacity-70 grayscale' 
                    : 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 hover:brightness-110 shadow-xl shadow-orange-500/30 hover:shadow-orange-500/50 hover:-translate-y-1'}`}
              >
                {state.isGenerating ? 'Analyzing...' : 'Generate Report'}
              </button>
            </div>
          </div>
        </div>

        {/* Progress State */}
        {state.isGenerating && (
          <div className="mb-16 animate-fade-in">
            <ProgressBar progress={state.progress} action={state.currentAction} />
          </div>
        )}

        {/* Error State */}
        {state.error && (
          <div className="mb-16 text-center p-6 rounded-[2rem] bg-red-50/80 border-2 border-red-100 text-red-600 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300 backdrop-blur-md animate-fade-in shadow-lg shadow-red-500/5">
            <div className="font-bold text-lg mb-1">Oops!</div>
            {state.error}
          </div>
        )}

        {/* Results Area */}
        {!state.isGenerating && news.length > 0 && (
          <div className="animate-fade-in space-y-12" style={{ animationDelay: '0.2s' }}>
            
            {/* Toolbar */}
            <div className="flex flex-col md:flex-row justify-between items-center sticky top-24 z-40 py-3 rounded-2xl px-4 md:px-6 mb-8
              backdrop-blur-xl bg-white/80 border border-white/40 shadow-lg shadow-slate-200/20
              dark:bg-black/70 dark:border-white/10 dark:shadow-black/20 transition-all">
              
              <div className="flex items-center space-x-4 mb-4 md:mb-0 w-full md:w-auto justify-between md:justify-start">
                <div className="flex items-center space-x-2">
                   <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 hidden md:block">
                    Results
                  </h2>
                  <span className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 px-3 py-1 rounded-full text-xs font-bold border border-slate-200 dark:border-slate-700">
                    {displayedNews.length}
                  </span>
                </div>

                {/* View Toggles */}
                <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                  <button 
                    onClick={() => setViewMode('list')}
                    className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white dark:bg-slate-600 shadow-sm text-amber-600 dark:text-amber-400' : 'text-slate-400 hover:text-slate-600'}`}
                  >
                    <List size={18} strokeWidth={2.5} />
                  </button>
                  <button 
                    onClick={() => setViewMode('grid')}
                    className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-white dark:bg-slate-600 shadow-sm text-amber-600 dark:text-amber-400' : 'text-slate-400 hover:text-slate-600'}`}
                  >
                    <LayoutGrid size={18} strokeWidth={2.5} />
                  </button>
                </div>
              </div>
              
              <div className="flex items-center space-x-3 w-full md:w-auto justify-end">
                {/* Favorite Toggle */}
                <button 
                  onClick={() => setShowFavorites(!showFavorites)}
                  className={`flex items-center space-x-1 p-2 rounded-xl transition-all ${showFavorites ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                  title={showFavorites ? (language === 'ZH' ? '顯示所有新聞' : 'Show All News') : (language === 'ZH' ? '顯示收藏' : 'Show Favorites')}
                >
                  <Heart size={18} strokeWidth={2.5} className={showFavorites ? 'fill-current' : ''} />
                  <span className="hidden sm:inline text-xs font-bold">
                    {showFavorites ? (language === 'ZH' ? '所有' : 'All') : (language === 'ZH' ? '收藏' : 'Favs')}
                  </span>
                  {favoriteNewsIds.size > 0 && (
                    <span className="ml-1 px-2 py-0.5 text-xs font-bold bg-red-500 text-white rounded-full">
                      {favoriteNewsIds.size}
                    </span>
                  )}
                </button>

                {/* Sort By Toggle */}
                <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                  <button 
                    onClick={() => setSortBy('category')}
                    className={`p-2 rounded-lg transition-all flex items-center space-x-1 ${sortBy === 'category' ? 'bg-white dark:bg-slate-600 shadow-sm text-amber-600 dark:text-amber-400' : 'text-slate-400 hover:text-slate-600'}`}
                  >
                    <SortAsc size={18} strokeWidth={2.5} />
                    <span className="hidden sm:inline text-xs font-bold">
                      {language === 'ZH' ? '主題' : 'Category'}
                    </span>
                  </button>
                  <button 
                    onClick={() => setSortBy('importance')}
                    className={`p-2 rounded-lg transition-all flex items-center space-x-1 ${sortBy === 'importance' ? 'bg-white dark:bg-slate-600 shadow-sm text-amber-600 dark:text-amber-400' : 'text-slate-400 hover:text-slate-600'}`}
                  >
                    <Star size={18} strokeWidth={2.5} />
                    <span className="hidden sm:inline text-xs font-bold">
                      {language === 'ZH' ? '重要性' : 'Importance'}
                    </span>
                  </button>
                </div>

                <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-1"></div>

                <LanguageToggle language={language} onChange={setLanguage} />
                
                <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-1"></div>

                <button
                  onClick={exportToWord}
                  className="flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95
                    bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200
                    dark:bg-blue-900/20 dark:text-blue-300 dark:hover:bg-blue-900/30 dark:border-blue-800"
                  title="Export to Word"
                >
                  <FileText className="w-4 h-4" />
                  <span className="hidden sm:inline">Word</span>
                </button>

                <button
                  onClick={copyNotionMarkdown}
                  className={`flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95
                    ${copied 
                      ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20 rotate-3' 
                      : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 shadow-sm dark:bg-white/10 dark:text-white dark:hover:bg-white/20 dark:border-white/10'}`}
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span className="hidden sm:inline">{copied ? 'Copied' : 'Notion'}</span>
                </button>
              </div>
            </div>

            {/* Categorized Sections */}
            {displaySections.map((section) => (
              <section key={section.categoryName} className="space-y-6">
                <div className="flex items-center space-x-3 px-2">
                  <div className="p-2.5 bg-white dark:bg-white/10 rounded-2xl shadow-sm border border-slate-100 dark:border-white/5">
                    {sortBy === 'category' ? getCategoryIcon(section.categoryName) : <Star className="w-5 h-5 text-amber-500 dark:text-amber-400" />}
                  </div>
                  <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">{section.categoryName}</h3>
                </div>
                
                <div className={`grid gap-6 ${viewMode === 'grid' ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'}`}>
                  {section.items.map((item) => (
                    <div 
                      key={item.id} 
                      className={`h-full ${viewMode === 'list' ? 'max-w-3xl mx-auto w-full' : ''}`}
                    >
                       <NewsCard 
                         item={item} 
                         language={language} 
                         onToggleFavorite={handleToggleFavorite}
                         isFavorite={favoriteNewsIds.has(item.id)}
                       />
                    </div>
                  ))}
                </div>
              </section>
            ))}
            {displayedNews.length === 0 && showFavorites && (
              <div className="text-center py-24 opacity-60">
                <div className="w-24 h-24 bg-gradient-to-br from-red-50 to-rose-50 dark:from-white/5 dark:to-white/5 backdrop-blur-md rounded-[2rem] flex items-center justify-center mx-auto mb-6 text-red-300 dark:text-gray-600 shadow-[inset_0_2px_4px_rgba(255,255,255,0.8)] border border-red-100 dark:border-white/5 animate-pulse">
                  <Heart className="w-12 h-12 fill-current" />
                </div>
                <p className="text-slate-400 dark:text-slate-500 font-bold text-xl tracking-tight">No Favorites Yet</p>
                <p className="text-slate-300 dark:text-slate-600 text-sm mt-2">Mark some news items as favorite to see them here.</p>
              </div>
            )}
          </div>
        )}

        {/* Empty State */}
        {!state.isGenerating && news.length === 0 && !state.error && (
          <div className="text-center py-24 opacity-60">
            <div className="w-24 h-24 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-white/5 dark:to-white/5 backdrop-blur-md rounded-[2rem] flex items-center justify-center mx-auto mb-6 text-amber-300 dark:text-gray-600 shadow-[inset_0_2px_4px_rgba(255,255,255,0.8)] border border-amber-100 dark:border-white/5 animate-pulse">
              <Leaf className="w-12 h-12" />
            </div>
            <p className="text-slate-400 dark:text-slate-500 font-bold text-xl tracking-tight">System Ready</p>
            <p className="text-slate-300 dark:text-slate-600 text-sm mt-2">Set parameters and initiate scan</p>
          </div>
        )}

      </main>
    </div>
  );
};

export default App;