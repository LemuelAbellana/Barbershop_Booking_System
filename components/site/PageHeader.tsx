import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  children?: ReactNode;
}

/** Top of every inner page: the h1 and one short line. */
export function PageHeader({ title, children }: PageHeaderProps) {
  return (
    <header className="mx-auto w-full max-w-6xl px-4 pt-12 pb-8 sm:px-6 md:pt-20 md:pb-12 lg:px-8">
      <h1
        data-animate="page-title"
        className="text-5xl leading-[0.9] sm:text-6xl md:text-8xl"
      >
        {title}
      </h1>
      {children ? (
        <p className="mt-6 max-w-prose text-lg text-muted-foreground">
          {children}
        </p>
      ) : null}
    </header>
  );
}
