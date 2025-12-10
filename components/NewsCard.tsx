import React from 'react';
import { ESGNewsItem, Language } from '../types';
import { ExternalLink, Calendar, Newspaper, Star, Heart } from 'lucide-react';

interface NewsCardProps {
  item: ESGNewsItem;
  language: Language;
  onToggleFavorite: (item: ESGNewsItem) => void;
  isFavorite: boolean;
}

export const NewsCard: React.FC<NewsCardProps> = ({ item, language, onToggleFavorite, isFavorite }) => {
  const title = language === 'ZH' ? item.title_zh : item.title_en;
  const summary = language === 'ZH' ? item.summary_zh : item.summary_en;

  const relevanceColor = (score: number) => {
    if (score >= 80) return 'bg-amber-500';
    if (score >= 60) return 'bg-orange-500';
    if (score >= 40) return 'bg-rose-500';
    return 'bg-slate-400';
  };

  return (
    <article className="group relative rounded-[2rem] p-8 transition-all duration-300 h-full flex flex-col
      bg-white/80 border border-slate-100 shadow-sm hover:shadow-[0_20px_40px_-15px_rgba(251,146,60,0.2)] hover:-translate-y-1 hover:border-amber-200
      dark:bg-gray-800/40 dark:border-white/5 dark:hover:bg-gray-800/60 dark:hover:border-white/10">
      
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-4">
        <div className="flex items-center space-x-3">
          <span className="flex items-center text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider bg-slate-100 dark:bg-white/5 px-2 py-1 rounded-lg">
            <Newspaper className="w-3 h-3 mr-1.5" />
            {item.source}
          </span>
          <span className="flex items-center text-xs text-slate-400 dark:text-slate-500 font-semibold">
            <Calendar className="w-3 h-3 mr-1.5" />
            {item.date}
          </span>
          <span className={`flex items-center text-xs font-bold text-white px-2 py-1 rounded-lg ${relevanceColor(item.relevance_score)}`}>
            <Star className="w-3 h-3 mr-1.5 fill-current text-white" />
            {item.relevance_score}%
          </span>
        </div>
        <button
          onClick={() => onToggleFavorite(item)}
          className="p-2 rounded-full transition-colors duration-200 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
          aria-label={isFavorite ? (language === 'ZH' ? '取消收藏' : 'Remove from favorites') : (language === 'ZH' ? '加入收藏' : 'Add to favorites')}
        >
          <Heart size={20} className={isFavorite ? 'fill-current text-red-500' : ''} />
        </button>
      </div>
      
      <h3 className="text-xl font-extrabold mb-4 leading-snug tracking-tight text-slate-800 dark:text-slate-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
        {title}
      </h3>
      
      <p className="text-base leading-relaxed mb-6 text-slate-600 dark:text-slate-400 font-medium flex-grow">
        {summary}
      </p>

      <div className="flex items-center justify-end pt-5 border-t border-slate-100 dark:border-white/5 mt-auto">
        <a 
          href={item.url} 
          target="_blank" 
          rel="noopener noreferrer"
          className="flex items-center text-sm font-bold transition-all px-4 py-2 rounded-xl
            text-amber-600 hover:bg-amber-50 hover:text-amber-700
            dark:text-amber-500 dark:hover:bg-amber-900/20 dark:hover:text-amber-400"
        >
          {language === 'EN' ? 'Read Full Story' : '閱讀全文'}
          <ExternalLink className="w-4 h-4 ml-1.5" />
        </a>
      </div>
    </article>
  );
};