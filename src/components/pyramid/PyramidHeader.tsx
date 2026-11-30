import { RefreshCw, BarChart2, Trophy, CalendarDays, Hash, Star } from "lucide-react";
import { IconToggle } from "../ui";
import { BackChevronIcon } from "../icons";
import { ToggleCaption } from "./ToggleCaption";
import { DisciplineToggle } from "./DisciplineToggle";
import type { DisciplineFilter } from "../../constants/climbGrades";
import { useToggleCaption } from "../../hooks/useToggleCaption";

type Props = {
  onRefresh: () => void;
  isRefreshing: boolean;
  onBack: () => void;
  showCounts: boolean;
  onToggleCounts: () => void;
  showSendsOnly: boolean;
  onToggleSendsOnly: () => void;
  showSessionCounts: boolean;
  onToggleSessionCounts: () => void;
  sortByStars: boolean;
  onToggleSortByStars: () => void;
  discipline: DisciplineFilter;
  onDiscipline: (d: DisciplineFilter) => void;
};

// Five toggles crowd the title on a phone: narrower toggles below 430px keep
// "Pyramid" whole from 390px up.
const TIGHT = "px-2 min-[430px]:px-2.5";

export function PyramidHeader({
  onRefresh,
  isRefreshing,
  onBack,
  showCounts,
  onToggleCounts,
  showSendsOnly,
  onToggleSendsOnly,
  showSessionCounts,
  onToggleSessionCounts,
  sortByStars,
  onToggleSortByStars,
  discipline,
  onDiscipline,
}: Props) {
  const { caption, show } = useToggleCaption();
  return (
    <div className="relative bg-gray-800 px-4 py-4">
      <ToggleCaption caption={caption} />
      <div className="flex justify-between items-center gap-2">
        <div className="flex min-w-0 items-center gap-1 min-[400px]:gap-2">
          <button onClick={onBack} className="text-gray-400 hover:text-white transition-colors p-2 -ml-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400" aria-label="Back">
            <BackChevronIcon />
          </button>
          <h1 className="truncate text-white text-xl font-bold">Pyramid</h1>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 min-[400px]:gap-2">
          {/* View toggles — grouped in one recessed well (like a B/I/U toolbar
              group) so "options that hold a state" read distinctly from the
              solid action buttons. Each segment lights up in accent when on. */}
          <div className="flex items-center gap-0.5 rounded-xl bg-gray-900 p-0.5 ring-1 ring-inset ring-white/5">
            <DisciplineToggle value={discipline} onChange={onDiscipline} onCaption={show} />
            <IconToggle
              padX={TIGHT}
              on={showSendsOnly}
              onToggle={() => {
                show(showSendsOnly ? "+ top rope and attempts" : "Lead sends only");
                onToggleSendsOnly();
              }}
              label="Toggle sends only"
              title={showSendsOnly ? "Lead sends only — tap to include top rope and attempts" : "Showing all — tap to filter to sends only"}
            >
              <Trophy size={16} />
            </IconToggle>
            <IconToggle
              padX={TIGHT}
              on={sortByStars}
              onToggle={() => {
                show(sortByStars ? "Sorted by date" : "Sorted by stars");
                onToggleSortByStars();
              }}
              label="Sort by stars"
              title={
                sortByStars
                  ? "Rows sorted by stars (yours, else the average) — tap to sort by date"
                  : "Rows sorted by date — tap to sort by stars"
              }
            >
              <Star size={16} />
            </IconToggle>
            <IconToggle
              padX={TIGHT}
              on={showCounts}
              onToggle={() => {
                show(showCounts ? "Counts hidden" : "+ counts per grade");
                onToggleCounts();
              }}
              label="Toggle counts"
              title="Toggle per-grade counts and cumulative bars"
            >
              <BarChart2 size={16} />
            </IconToggle>
            <IconToggle
              padX={TIGHT}
              on={showSessionCounts}
              onToggle={() => {
                show(showSessionCounts ? "Count climbs" : "Count sessions");
                onToggleSessionCounts();
              }}
              label="Toggle session vs climb counts"
              title={
                showSessionCounts
                  ? "Tile numbers show sessions — tap to count climbs"
                  : "Tile numbers show climbs — tap to count sessions"
              }
            >
              {showSessionCounts ? <CalendarDays size={16} /> : <Hash size={16} />}
            </IconToggle>
          </div>

          {/* Divider separates stateful toggles from imperative actions. */}
          <div className="w-px h-7 bg-gray-700" />

          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="bg-gray-700 text-gray-200 px-2.5 py-2 rounded-lg flex items-center text-sm hover:bg-gray-600 hover:text-white transition-colors disabled:text-gray-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
            title="Refresh from Mountain Project"
            aria-label="Refresh from Mountain Project"
          >
            <RefreshCw size={16} className={isRefreshing ? "animate-spin" : ""} />
          </button>
        </div>
      </div>
    </div>
  );
}
