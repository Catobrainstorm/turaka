import type { ReactNode } from 'react';

const icon = (body: ReactNode) => function Icon({ size = 24 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{body}</svg>;
};

export const HomeIcon = icon(<path d="M3.5 11.5 12 4l8.5 7.5M6 10v9.5h12V10M10 19.5v-5h4v5" />);
export const DiscoverIcon = icon(<><circle cx="11" cy="11" r="6.8" /><path d="m16.2 16.2 4.3 4.3" /></>);
export const CreateIcon = icon(<path d="M5 19 16.5 7.5M14 5l5 5M5 19l1-4M5 19l4-1M6 4v4M4 6h4M19 15v4M17 17h4" />);
export const ProfileIcon = icon(<><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c.8-4 3.700-6 7.500-6s6.700 2 7.500 6" /></>);
export const MotionIcon = icon(<><circle cx="15" cy="12" r="5.5" /><path d="M2.500 9h4M1.500 12h5M2.500 15h4" /></>);
export const StillIcon = icon(<><circle cx="12" cy="12" r="7.500" /><path d="M10 9.500v5M14 9.500v5" /></>);
export const CloseIcon = icon(<path d="m6 6 12 12M18 6 6 18" />);
export const ShareIcon = icon(<path d="M12 15V4M8 7.500 12 3.500l4 4M5 12v7.500h14V12" />);
export const PrevIcon = icon(<path d="m14.500 5-7 7 7 7" />);
export const NextIcon = icon(<path d="m9.500 5 7 7-7 7" />);
export const GuideIcon = icon(<><path d="M12 21v-7M12 10V8M12 4V3M5 4h11.500l3 2-3 2H5zM19 10H7.500l-3 2 3 2H19z" /></>);
export const FilterIcon = icon(<path d="M4 7h16M7 12h10M10 17h4" />);

export function HeartIcon({ filled, size = 22 }: { filled?: boolean; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? '#d81e63' : 'none'} stroke={filled ? '#d81e63' : 'currentColor'} strokeWidth="1.9" strokeLinejoin="round" aria-hidden><path d="M12 20S3.800 15.200 3.800 9.300A4.500 4.500 0 0 1 12 6.700a4.500 4.500 0 0 1 8.200 2.600C20.200 15.200 12 20 12 20Z" /></svg>;
}
