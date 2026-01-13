import React from 'react';
import { Cpu, Twitter, Linkedin, Instagram } from 'lucide-react';
import { useAppContext } from '../context';

export const Footer = () => {
    const { t } = useAppContext();
    return (
        <footer className="bg-white dark:bg-dark border-t border-gray-200 dark:border-white/5 py-12 transition-colors">
            <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-4 gap-8 mb-8">
                <div>
                    <div className="flex items-center gap-2 mb-4">
                        <Cpu className="text-primary w-6 h-6" />
                        <span className="text-lg font-display font-bold text-gray-800 dark:text-white">{t('appTitle')}</span>
                    </div>
                    <p className="text-sm text-gray-500">{t('aboutDesc').substring(0, 100)}...</p>
                </div>
                <div>
                    <h4 className="font-bold text-gray-800 dark:text-white mb-4">{t('resources')}</h4>
                    <ul className="space-y-2 text-sm text-gray-500">
                        <li><a href="#" className="hover:text-primary">Blog</a></li>
                        <li><a href="#" className="hover:text-primary">Guides</a></li>
                        <li><a href="#" className="hover:text-primary">Help Center</a></li>
                    </ul>
                </div>
                <div>
                    <h4 className="font-bold text-gray-800 dark:text-white mb-4">{t('legal')}</h4>
                    <ul className="space-y-2 text-sm text-gray-500">
                        <li><a href="#" className="hover:text-primary">Privacy</a></li>
                        <li><a href="#" className="hover:text-primary">Terms</a></li>
                        <li><a href="#" className="hover:text-primary">Cookies</a></li>
                    </ul>
                </div>
                <div>
                    <h4 className="font-bold text-gray-800 dark:text-white mb-4">{t('connect')}</h4>
                     <div className="flex gap-4">
                        <a href="#" className="text-gray-400 hover:text-primary"><Twitter size={20}/></a>
                        <a href="#" className="text-gray-400 hover:text-primary"><Linkedin size={20}/></a>
                        <a href="#" className="text-gray-400 hover:text-primary"><Instagram size={20}/></a>
                    </div>
                </div>
            </div>
            <div className="text-center text-xs text-gray-500 pt-8 border-t border-gray-200 dark:border-white/5">
                © 2024 {t('appTitle')}. {t('footerCreatedBy')} Khalid Wadi.
            </div>
        </footer>
    );
};
