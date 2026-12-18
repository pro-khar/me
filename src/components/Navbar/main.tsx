import { useState } from "react";
import { ChevronDown, Download } from "lucide-react";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTrigger,
} from "../ui/drawer";
import { Button } from "../ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../ui/tooltip";
import { ResumeDialog } from "../ResumeGate/ResumeDialog";

function Navbar() {
  const [resumeOpen, setResumeOpen] = useState(false);
  const navElement: { name: string; href: string; comingSoon?: boolean }[] = [
    { name: "About", href: "#about" },
    { name: "Skills", href: "#skills" },
    { name: "Experience", href: "#experience" },
    { name: "Projects", href: "#projects", comingSoon: true },

    { name: "Contact", href: "#contact", comingSoon: true },
  ];
  return (
    <>
      <div className="md:flex hidden items-center font-ibm-mono font-medium fixed top-2 z-50">
        <TooltipProvider delayDuration={100}>
          <div className="flex border-black border-[3px] border-r-0">
            <a
              href="#hero"
              aria-label="Back to top"
              className="flex items-center gap-2 bg-[#0086e6] text-white border-r-[3px] border-black lg:pr-3"
            >
              <img src="/logo.svg" alt="" className="size-12 shrink-0" />
              <span className="hidden lg:flex flex-col uppercase leading-none">
                <span className="text-[10px] tracking-widest text-white/75">
                  since
                </span>
                <span className="text-sm font-semibold">2020</span>
              </span>
            </a>
            {navElement.map((nav, i) => {
              const link = (
                <a
                  key={nav.href}
                  href={nav.href}
                  className="bg-[#24b5cf] dark:bg-zinc-700/55 backdrop-blur-md px-3 lg:px-4 py-3 hover:text-white hover:bg-zinc-700 dark:hover:bg-zinc-500 transition-all duration-300"
                >
                  <span className="text-white mr-1">0{i + 1}</span>
                  {nav.name}
                </a>
              );
              return nav.comingSoon ? (
                <Tooltip key={nav.href}>
                  <TooltipTrigger asChild>{link}</TooltipTrigger>
                  <TooltipContent side="bottom">Coming soon</TooltipContent>
                </Tooltip>
              ) : (
                link
              );
            })}
          </div>
        </TooltipProvider>
        <button
          type="button"
          onClick={() => setResumeOpen(true)}
          className="bg-primary dark:bg-zinc-500 border-black border-[3px] px-3 lg:px-4 py-3 hover:text-white hover:bg-zinc-700 dark:hover:bg-zinc-800 transition-all duration-300 flex gap-2"
        >
          <Download /> Resume
        </button>
      </div>

      <Drawer>
        <DrawerTrigger asChild>
          <Button size="icon" className="md:hidden fixed top-2 left-2 z-50">
            <ChevronDown />
          </Button>
        </DrawerTrigger>
        <DrawerContent className="border-black dark:border-white/55 bg-primary-foreground border-[3px] rounded-none">
          <div className="grid grid-cols-2 gap-2 p-4">
            {navElement.map((nav, i) => (
              <DrawerClose asChild key={nav.href}>
                <Button
                  asChild
                  className="dark:border-white/55 dark:text-white py-6 w-full bg-[#24b5cf] dark:bg-zinc-700 hover:bg-zinc-700 dark:hover:bg-zinc-500 hover:text-white"
                >
                  <a href={nav.href}>
                    <span className="text-white mr-1">0{i + 1}</span>
                    {nav.name}
                    {nav.comingSoon && (
                      <span className="text-[10px] uppercase bg-black text-white px-1 rounded-sm">
                        Soon
                      </span>
                    )}
                  </a>
                </Button>
              </DrawerClose>
            ))}
            <DrawerClose asChild>
              <Button
                onClick={() => setResumeOpen(true)}
                className="dark:border-white/55 dark:text-white py-6 w-full bg-primary hover:bg-zinc-700 dark:hover:bg-zinc-500 hover:text-white"
              >
                <Download /> Resume
              </Button>
            </DrawerClose>
          </div>
        </DrawerContent>
      </Drawer>

      <ResumeDialog open={resumeOpen} onOpenChange={setResumeOpen} />
    </>
  );
}

export default Navbar;
