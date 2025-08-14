import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { 
  getCalendarDates, 
  isCurrentMonth, 
  isToday, 
  nextMonth, 
  previousMonth,
  getDateString,
  getDayNames,
  getMonthName,
  formatDate
} from '@/lib/date-utils';

interface CalendarSidebarProps {
  currentDate: Date;
  selectedDate: string;
  onDateChange: (date: Date) => void;
  onDateSelect: (date: string) => void;
  isDayOff: (date: string) => boolean;
  hasTasksOrEvents: (date: string) => boolean;
  getTaskPriorities: (date: string) => string[];
  className?: string;
}

export function CalendarSidebar({
  currentDate,
  selectedDate,
  onDateChange,
  onDateSelect,
  isDayOff,
  hasTasksOrEvents,
  getTaskPriorities,
  className,
}: CalendarSidebarProps) {
  const { i18n } = useTranslation();
  const language = i18n.language;

  const calendarDates = getCalendarDates(currentDate);
  const dayNames = getDayNames(language);
  const monthName = getMonthName(currentDate, language);

  const handlePreviousMonth = () => {
    onDateChange(previousMonth(currentDate));
  };

  const handleNextMonth = () => {
    onDateChange(nextMonth(currentDate));
  };

  const handleDateClick = (date: Date) => {
    onDateSelect(getDateString(date));
  };

  const getPriorityDots = (date: Date) => {
    const dateStr = getDateString(date);
    const priorities = getTaskPriorities(dateStr);
    
    return priorities.map(priority => (
      <div
        key={priority}
        className={cn(
          'w-1 h-1 rounded-full',
          priority === 'high' && 'bg-red-400',
          priority === 'medium' && 'bg-amber-400',
          priority === 'low' && 'bg-gray-400'
        )}
      />
    ));
  };

  return (
    <div className={cn('w-full lg:w-[30%] bg-white border-r border-gray-200 flex flex-col', className)}>
      {/* Month Navigation */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={handlePreviousMonth}
            className="p-2 hover:bg-gray-100"
            data-testid="button-previous-month"
          >
            <ChevronLeft className="h-4 w-4 text-gray-600" />
          </Button>
          
          <div className="text-center">
            <h2 className="text-lg font-semibold text-gray-900" data-testid="text-current-month">
              {monthName}
            </h2>
          </div>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={handleNextMonth}
            className="p-2 hover:bg-gray-100"
            data-testid="button-next-month"
          >
            <ChevronRight className="h-4 w-4 text-gray-600" />
          </Button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="flex-1 p-4">
        {/* Day Headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {dayNames.map((day, index) => (
            <div
              key={index}
              className="text-center text-xs font-medium text-gray-500 py-2"
              data-testid={`text-day-header-${index}`}
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Dates */}
        <div className="grid grid-cols-7 gap-1">
          {calendarDates.map((date, index) => {
            const dateStr = getDateString(date);
            const isCurrentMonthDate = isCurrentMonth(date, currentDate);
            const isTodayDate = isToday(date);
            const isSelected = dateStr === selectedDate;
            const isDayOffDate = isDayOff(dateStr);
            const hasTasks = hasTasksOrEvents(dateStr);
            const priorityDots = getPriorityDots(date);

            return (
              <button
                key={index}
                onClick={() => handleDateClick(date)}
                className={cn(
                  'aspect-square p-1 text-xs rounded-md transition-colors relative',
                  !isCurrentMonthDate && 'text-gray-300 hover:bg-gray-50',
                  isCurrentMonthDate && !isSelected && !isDayOffDate && 'text-gray-700 hover:bg-blue-50',
                  isSelected && !isDayOffDate && 'text-white bg-primary hover:bg-primary/90',
                  isDayOffDate && !isSelected && 'text-white bg-accent hover:bg-accent/90',
                  isDayOffDate && isSelected && 'text-white bg-accent hover:bg-accent/90',
                  isTodayDate && !isSelected && !isDayOffDate && 'text-primary font-semibold border border-primary bg-blue-50'
                )}
                data-testid={`button-date-${dateStr}`}
              >
                {formatDate(date, 'd', language)}
                
                {/* Today indicator */}
                {isTodayDate && !isSelected && (
                  <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-primary rounded-full" />
                )}
                
                {/* Day off indicator */}
                {isDayOffDate && (
                  <div className="absolute bottom-0.5 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-white rounded-full" />
                )}
                
                {/* Task priority indicators */}
                {priorityDots.length > 0 && (
                  <div className="absolute bottom-0.5 left-1/2 transform -translate-x-1/2 flex space-x-0.5">
                    {priorityDots}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
