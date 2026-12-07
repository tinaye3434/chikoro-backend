import {
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  Settings,
  Users,
  Wallet,
} from 'lucide-react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  navGroups: [
    {
      title: 'Overview',
      items: [
        {
          title: 'Dashboard',
          url: '/',
          icon: LayoutDashboard,
        },
      ],
    },
    {
      title: 'Academics',
      items: [
        {
          title: 'Schools',
          url: '/schools',
          icon: GraduationCap,
        },
        {
          title: 'Programmes',
          url: '/programmes',
          icon: BookOpen,
        },
        {
          title: 'Classes',
          url: '/classes',
          icon: Users,
        },
        {
          title: 'Courses',
          url: '/courses',
          icon: BookOpen,
        },
        {
          title: 'Academic Years & Terms',
          url: '/academic-years',
          icon: CalendarDays,
        },
      ],
    },
    {
      title: 'People & Students',
      items: [
        {
          title: 'Students',
          url: '/students',
          icon: GraduationCap,
        },
        {
          title: 'Lecturers',
          url: '/lecturers',
          icon: Users,
        },
        {
          title: 'Enrollments',
          url: '/enrollments',
          icon: ClipboardCheck,
        },
        {
          title: 'Attendance',
          url: '/attendance',
          icon: ClipboardCheck,
        },
        {
          title: 'Results',
          url: '/results',
          icon: BookOpen,
        },
      ],
    },
    {
      title: 'Finance & Administration',
      items: [
        {
          title: 'Fee Types & Structures',
          url: '/fees',
          icon: Wallet,
        },
        {
          title: 'Invoices',
          url: '/invoices',
          icon: Wallet,
        },
        {
          title: 'Payments',
          url: '/payments',
          icon: Wallet,
        },
        {
          title: 'Users & Roles',
          url: '/users-and-roles',
          icon: Users,
        },
        {
          title: 'Settings',
          icon: Settings,
          items: [
            { title: 'Profile', url: '/settings' },
            { title: 'Account', url: '/settings/account' },
            { title: 'Appearance', url: '/settings/appearance' },
            { title: 'Notifications', url: '/settings/notifications' },
            { title: 'Display', url: '/settings/display' },
          ],
        },
      ],
    },
  ],
}
