import AdPlacement from '../common/AdPlacement';
import { useLanguage } from "../../context/LanguageContext";import { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Users, Hash, ArrowRight, ChevronRight } from 'lucide-react';
import { networkApi } from '../../api/networkApi';
import { postApi } from '../../api/postApi';
import { useAuth } from '../../context/AuthContext';
import VerifiedBadge from '../common/VerifiedBadge';
import { Link } from 'react-router-dom';

interface RightSidebarProps {
  posts: any[];
  followedUsers: string[];
  onFollowSuggestion: (userId: string) => void;
  onNavigate: (tab: any) => void;
  onOpenProfile?: (userId: string) => void;
}

export default function RightSidebar({ posts, followedUsers, onFollowSuggestion, onNavigate, onOpenProfile }: RightSidebarProps) {const { t } = useLanguage();
  const { user } = useAuth();
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [globalTopics, setGlobalTopics] = useState<[string, number][]>([]);
  const asideRef = useRef<HTMLElement>(null);
  const [stickyTop, setStickyTop] = useState(89);
  useEffect(() => {
    const updateTop = () => {
      if (!asideRef.current) return;
      setStickyTop(Math.min(89, window.innerHeight - asideRef.current.offsetHeight - 20));
    };
    updateTop();
    const ro = typeof ResizeObserver !== 'undefined' && asideRef.current ? new ResizeObserver(updateTop) : null;
    if (ro && asideRef.current) ro.observe(asideRef.current);
    window.addEventListener('resize', updateTop);
    return () => { ro?.disconnect(); window.removeEventListener('resize', updateTop); };
  }, []);
  useEffect(() => {
    networkApi.getSuggestions(!user?.id).then((users) => setSuggestions((users || []).slice(0, 4))).
    catch((error) => console.error('Failed to load network suggestions', error));
  }, [user?.id]);
  useEffect(() => {
    postApi.trendingTopics().then((rows) => {
      if (Array.isArray(rows)) setGlobalTopics(rows.map((r: any) => [`#${r.tag}`, Number(r.count || 0)]));
    }).catch(() => {});
  }, []);
  const topics = useMemo(() => {
    if (globalTopics.length > 0) return globalTopics;
    const counts = new Map<string, number>();
    posts.forEach((post) => {
      const tags = `${post.title || ''} ${post.content || ''}`.match(/#[\p{L}\p{N}_]+/gu) || [];
      new Set([...tags.map((tag) => tag.toLowerCase()), ...(post.hashtags || []).map((item: any) => `#${item.tag}`.toLowerCase())]).forEach((tag) => counts.set(tag, (counts.get(tag) || 0) + 1));
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [globalTopics, posts]);
  return (
    <aside ref={asideRef} style={{ top: `${stickyTop}px` }} className="poster-right" tabIndex={0} aria-label={t("Panel samping beranda")}><AdPlacement placement="sidebar"/>
      <section className="poster-panel">
        <div className="poster-panel-heading"><h3><Flame size={20} />{t("Trending Topics")}</h3><Link to={user ? "/search" : "/explore"}>{t("Lihat Semua")}<ArrowRight size={14} /></Link></div>
        <div className="poster-topics">
          {topics.map(([tag, count]) => <Link key={tag} to={`${user ? '/search' : '/explore'}?q=${encodeURIComponent(tag)}`}><Hash size={17} /><strong>{tag}</strong><span>{count} {t("posts")}</span><ChevronRight size={17} /></Link>)}
          {topics.length === 0 && <p className="poster-empty">{t("Hashtag dari postingan akan muncul di sini.")}</p>}
        </div>
      </section>
      <section className="poster-panel">
        <div className="poster-panel-heading"><h3><Users size={19} />{t("Suggested People")}</h3><button onClick={() => user ? onNavigate('network') : onNavigate('explore')}>{t("Lihat Semua")}<ArrowRight size={14} /></button></div>
        <div className="poster-people">
          {suggestions.map((suggestedUser) => {
            const id = String(suggestedUser.id);
            const followed = followedUsers.includes(id);
            return <div key={id} className="poster-person">
              <button className="poster-person-avatar" onClick={() => onOpenProfile?.(suggestedUser.username || id)} aria-label={`Profil ${suggestedUser.name}`}>
                {suggestedUser.avatar_url ? <img src={suggestedUser.avatar_url} alt="" /> : suggestedUser.name?.slice(0, 1).toUpperCase()}
              </button>
              <button className="poster-person-info" onClick={() => onOpenProfile?.(suggestedUser.username || id)}><strong className="inline-flex items-center gap-1">{suggestedUser.name}{suggestedUser.is_blue_verified && <VerifiedBadge size={13} />}</strong><span>@{suggestedUser.username || t("user")}</span><span>{suggestedUser.followers_count != null ? `${suggestedUser.followers_count} followers` : suggestedUser.title || suggestedUser.company || ''}</span></button>
              <button className="poster-follow" disabled={followed} onClick={() => onFollowSuggestion(id)}>{followed ? t("Following") : t("Follow")}</button>
            </div>;
          })}
          {suggestions.length === 0 && <p className="poster-empty">{t("Belum ada rekomendasi pengguna.")}</p>}
        </div>
      </section>
      <Link to={user ? "/network" : "/explore"} className="poster-discover"><div><strong>{t("Jelajahi Dunia")}<br />{t("dengan Postinganmu")}</strong><p>{t("Bagikan momen terbaikmu")}<br />{t("di seluruh dunia")}</p></div><span><ChevronRight size={22} /></span></Link>
      <footer className="poster-footer"><div><Link to="/about">{t("About Us")}</Link><Link to="/terms">{t("Terms & Conditions")}</Link><Link to="/privacy">{t("Privacy Policy")}</Link><Link to="/advertise">{t("Advertise")}</Link><Link to="/investor-relations">{t("Investor Relations")}</Link><Link to="/sitemaps">{t("Sitemaps.xml")}</Link></div><p>© {new Date().getFullYear()} {t("postter.us. Semua hak dilindungi.")}</p></footer>
    </aside>);

}
