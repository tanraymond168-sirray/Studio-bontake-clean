

"use client";

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { getUsers } from '@/services/users';

const formatBreadcrumbSegment = (segment: string) => {
    return segment
        .replace(/-/g, ' ')
        .replace(/\b\w/g, char => char.toUpperCase());
};

export const Breadcrumbs = () => {
    const pathname = usePathname();
    const [breadcrumbs, setBreadcrumbs] = useState<{ label: string; href: string }[]>([]);

    useEffect(() => {
        const generateBreadcrumbs = async () => {
            const segments = pathname.split('/').filter(Boolean);
            const newBreadcrumbs: { label: string; href: string }[] = [];

            if (segments.length > 0) {
                newBreadcrumbs.push({ label: 'Dashboard', href: '/dashboard' });
            }

            let currentPath = '';
            for (let i = 1; i < segments.length; i++) {
                const segment = segments[i];
                currentPath += `/${segments[i-1]}`;
                
                let label = formatBreadcrumbSegment(segment);
                const href = `${currentPath}/${segment}`;

                // Special handling for employee ID
                if (segments[i-1] === 'employees' && segment.startsWith('U-')) {
                     try {
                        const users = await getUsers();
                        const user = users.find(u => u.id === segment);
                        if (user) {
                            label = user.name;
                        }
                    } catch (e) {
                        console.error("Failed to fetch user for breadcrumb", e)
                    }
                }

                 // Check if the previous segment is also a dynamic route, if so, don't add it
                if (i > 1 && segments[i-1].startsWith('U-')) {
                   // This logic can be improved for deeper nested dynamic routes
                } else if (i > 0 && segments[i-1] !== 'dashboard') {
                     const prevSegment = segments[i-1];
                     const prevHref = `/${segments.slice(0, i).join('/')}`;
                     if (!newBreadcrumbs.some(b => b.href === prevHref)) {
                         newBreadcrumbs.push({ label: formatBreadcrumbSegment(prevSegment), href: prevHref });
                     }
                }

                if (!newBreadcrumbs.some(b => b.href === href)) {
                    newBreadcrumbs.push({ label, href });
                }
            }
            // Filter out dashboard if it's not the only crumb
            if(newBreadcrumbs.length > 1 && newBreadcrumbs[0].href === '/dashboard' && segments[1] !== 'dashboard') {
                 // Do nothing, keep dashboard
            }

            // Remove duplicates
             const uniqueBreadcrumbs = newBreadcrumbs.reduce((acc, current) => {
                if (!acc.find(item => item.href === current.href)) {
                    acc.push(current);
                }
                return acc;
            }, [] as { label: string; href: string }[]);
            
            // Only show breadcrumbs if there's more than just the dashboard link
            if (uniqueBreadcrumbs.length > 1) {
                 setBreadcrumbs(uniqueBreadcrumbs);
            } else {
                 setBreadcrumbs([]);
            }

        };

        generateBreadcrumbs();
    }, [pathname]);
    
    if (breadcrumbs.length === 0) {
        return null;
    }

    return (
        <nav aria-label="Breadcrumb" className="pb-2">
            <ol className="flex items-center space-x-2 text-sm text-muted-foreground">
                {breadcrumbs.map((breadcrumb, index) => {
                    const isLast = index === breadcrumbs.length - 1;
                    return (
                        <React.Fragment key={breadcrumb.href}>
                            {index > 0 && (
                                <li>
                                    <ChevronRight className="h-4 w-4" />
                                </li>
                            )}
                            <li>
                                {isLast ? (
                                    <span className="font-medium text-foreground">{breadcrumb.label}</span>
                                ) : (
                                    <Link href={breadcrumb.href} className="hover:text-foreground">
                                        {breadcrumb.label}
                                    </Link>
                                )}
                            </li>
                        </React.Fragment>
                    );
                })}
            </ol>
        </nav>
    );
};
