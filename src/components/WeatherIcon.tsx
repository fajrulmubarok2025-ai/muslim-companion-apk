import React from 'react';
import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Moon,
  Sun,
} from 'lucide-react';
import type { WeatherConditionKind } from '../utils/weather';

interface WeatherIconProps {
  kind: WeatherConditionKind;
  className?: string;
}

export const WeatherIcon: React.FC<WeatherIconProps> = React.memo(
  ({ kind, className = 'w-4 h-4' }) => {
    switch (kind) {
      case 'sun':
        return <Sun className={`${className} text-amber-300`} aria-hidden="true" />;
      case 'moon':
        return <Moon className={`${className} text-sky-200`} aria-hidden="true" />;
      case 'cloud-sun':
        return <CloudSun className={`${className} text-amber-300`} aria-hidden="true" />;
      case 'fog':
        return <CloudFog className={`${className} text-slate-300`} aria-hidden="true" />;
      case 'rain':
        return <CloudRain className={`${className} text-sky-300`} aria-hidden="true" />;
      case 'storm':
        return <CloudLightning className={`${className} text-amber-300`} aria-hidden="true" />;
      default:
        return <Cloud className={`${className} text-slate-200`} aria-hidden="true" />;
    }
  }
);
