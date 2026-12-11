import { format } from 'date-fns'
import { Calendar as CalendarIcon } from 'lucide-react'
import { calendarWindow } from '@/lib/dates'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

type DatePickerProps = {
  selected: Date | undefined
  onSelect: (date: Date | undefined) => void
  placeholder?: string
  /**
   * Days the calendar refuses. Defaults to “no future date” (the birth-date
   * rule); academic calendars pass their own predicate.
   */
  disabled?: (date: Date) => boolean
  /**
   * First month the year dropdown lists. The default is a century back, because the picker is
   * used for dates of birth; a picker that may hold a future date passes
   * `calendarWindow({ yearsForward })` instead.
   */
  startMonth?: Date
  /** Last month the year dropdown lists; the current month unless a window says otherwise. */
  endMonth?: Date
}

const noFutureDates = (date: Date) =>
  date > new Date() || date < new Date('1900-01-01')

/** Birth dates: a century of years to choose from, nothing in the future. */
const birthDateWindow = calendarWindow({
  yearsBack: new Date().getFullYear() - 1900,
})

export function DatePicker({
  selected,
  onSelect,
  placeholder = 'Pick a date',
  disabled = noFutureDates,
  startMonth = birthDateWindow.startMonth,
  endMonth = birthDateWindow.endMonth,
}: DatePickerProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant='outline'
          data-empty={!selected}
          className='w-60 justify-start text-start font-normal data-[empty=true]:text-muted-foreground'
        >
          {selected ? (
            format(selected, 'MMM d, yyyy')
          ) : (
            <span>{placeholder}</span>
          )}
          <CalendarIcon className='ms-auto h-4 w-4 opacity-50' />
        </Button>
      </PopoverTrigger>
      <PopoverContent className='w-auto p-0'>
        <Calendar
          mode='single'
          captionLayout='dropdown'
          selected={selected}
          onSelect={onSelect}
          defaultMonth={selected ?? endMonth}
          startMonth={startMonth}
          endMonth={endMonth}
          disabled={disabled}
        />
      </PopoverContent>
    </Popover>
  )
}
