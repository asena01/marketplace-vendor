import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../services/admin.service';

@Component({
  selector: 'app-admin-system-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="rounded-[28px] bg-gradient-to-br from-slate-900 via-slate-800 to-cyan-900 px-6 py-7 text-white shadow-xl">
        <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p class="text-xs font-bold uppercase tracking-[0.24em] text-cyan-200">Admin Users</p>
            <h2 class="mt-3 text-3xl font-black tracking-tight">System Users</h2>
            <p class="mt-2 max-w-3xl text-sm text-slate-200">
              Review admin accounts, customers, and vendors from one oversight workspace.
            </p>
          </div>
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div class="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
              <p class="text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-100">Visible</p>
              <p class="mt-2 text-2xl font-black">{{ users().length }}</p>
            </div>
            <div class="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
              <p class="text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-100">Total</p>
              <p class="mt-2 text-2xl font-black">{{ totalItems() }}</p>
            </div>
            <div class="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
              <p class="text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-100">Verified</p>
              <p class="mt-2 text-2xl font-black">{{ getVerifiedCount() }}</p>
            </div>
            <div class="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
              <p class="text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-100">Vendors</p>
              <p class="mt-2 text-2xl font-black">{{ getUserTypeCount('vendor') }}</p>
            </div>
          </div>
        </div>
      </div>

      <div class="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex flex-col gap-3 lg:flex-row">
          <label class="flex-1">
            <span class="mb-2 block text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Search Users</span>
            <input
              type="text"
              [(ngModel)]="searchTerm"
              placeholder="Search by name or email"
              class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 outline-none transition focus:border-cyan-400 focus:bg-white"
            />
          </label>
          <label class="w-full lg:max-w-xs">
            <span class="mb-2 block text-xs font-bold uppercase tracking-[0.18em] text-slate-500">User Type</span>
            <select
              [(ngModel)]="filterUserType"
              class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 outline-none transition focus:border-cyan-400 focus:bg-white"
            >
              <option value="">All Types</option>
              <option value="admin">Admin</option>
              <option value="customer">Customer</option>
              <option value="vendor">Vendor</option>
            </select>
          </label>
          <div class="flex gap-2">
            <button
              (click)="searchUsers()"
              class="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              <span class="material-icons text-base">search</span>
              Search
            </button>
            <button
              (click)="openAddUserModal()"
              class="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-700"
            >
              <span class="material-icons text-base">person_add</span>
              Add User
            </button>
          </div>
        </div>
      </div>

      @if (users().length === 0) {
        <div class="rounded-[24px] border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm">
          <span class="material-icons text-5xl text-slate-300">people_outline</span>
          <h3 class="mt-4 text-xl font-black tracking-tight text-slate-900">No users found</h3>
          <p class="mt-2 text-sm text-slate-500">Try adjusting the filter or load a different page.</p>
        </div>
      } @else {
        <section class="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm">
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-slate-200">
              <thead class="bg-slate-50">
                <tr class="text-left text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">
                  <th class="px-6 py-4">User</th>
                  <th class="px-6 py-4">Type</th>
                  <th class="px-6 py-4">Phone</th>
                  <th class="px-6 py-4">Verified</th>
                  <th class="px-6 py-4">Joined</th>
                  <th class="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 bg-white">
                @for (user of users(); track user._id) {
                  <tr class="transition hover:bg-slate-50/80">
                    <td class="px-6 py-5">
                      <p class="text-sm font-bold text-slate-900">{{ user.name }}</p>
                      <p class="mt-1 text-xs text-slate-500">{{ user.email }}</p>
                    </td>
                    <td class="px-6 py-5">
                      <span [class]="'inline-flex rounded-full px-3 py-1 text-xs font-bold ' + getUserTypeBadgeClass(user.userType)">
                        {{ user.userType }}
                      </span>
                    </td>
                    <td class="px-6 py-5 text-sm text-slate-600">{{ user.phone || '-' }}</td>
                    <td class="px-6 py-5">
                      <span [class]="'inline-flex rounded-full px-3 py-1 text-xs font-bold ' + (user.isVerified ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700')">
                        {{ user.isVerified ? 'Verified' : 'Unverified' }}
                      </span>
                    </td>
                    <td class="px-6 py-5 text-sm text-slate-600">{{ user.createdAt | date:'mediumDate' }}</td>
                    <td class="px-6 py-5 text-right">
                      <div class="flex justify-end gap-2">
                        <button
                          (click)="editUser(user._id)"
                          class="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        <button
                          (click)="deleteUser(user._id)"
                          class="rounded-2xl bg-rose-100 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-200"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }

      @if (totalPages() > 1 && users().length > 0) {
        <div class="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm">
          <div class="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <div class="text-sm font-medium text-slate-500">
              Page {{ currentPage() }} of {{ totalPages() }} · {{ totalItems() }} total users
            </div>
            <div class="flex items-center gap-2">
              <button
                (click)="previousPage()"
                [disabled]="currentPage() === 1"
                class="rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Prev
              </button>
              <div class="flex gap-1">
                @for (page of getPageNumbers(); track page) {
                  <button
                    (click)="goToPage(page)"
                    [class]="page === currentPage() ? 'rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white' : 'rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50'"
                  >
                    {{ page }}
                  </button>
                }
              </div>
              <button
                (click)="nextPage()"
                [disabled]="currentPage() === totalPages()"
                class="rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .material-icons {
      font-size: 24px;
      height: 24px;
      width: 24px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
  `]
})
export class AdminSystemUsersComponent implements OnInit {
  users = signal<any[]>([]);
  searchTerm = '';
  filterUserType = '';

  // Pagination
  currentPage = signal(1);
  pageSize = signal(10);
  totalItems = signal(0);
  totalPages = signal(0);

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    console.log(`🔄 Loading users - Page: ${this.currentPage()}, Type: ${this.filterUserType || 'all'}`);

    this.adminService.getUsers(this.currentPage(), this.pageSize(), this.filterUserType || undefined).subscribe({
      next: (response: any) => {
        console.log('✅ Users API Response:', response);

        // Handle response with data
        if (response.data) {
          const userList = Array.isArray(response.data) ? response.data : [response.data];
          this.users.set(userList);

          // Handle pagination
          if (response.pagination) {
            this.totalItems.set(response.pagination.total);
            this.totalPages.set(response.pagination.pages);
          } else {
            // Default pagination if not provided
            this.totalItems.set(userList.length);
            this.totalPages.set(1);
          }

          console.log(`📊 Loaded ${userList.length} users`);
        } else {
          this.users.set([]);
          this.totalItems.set(0);
          this.totalPages.set(0);
        }
      },
      error: (error: any) => {
        console.error('❌ Error loading users:', error);
        this.users.set([]);
        this.totalItems.set(0);
        this.totalPages.set(0);
      }
    });
  }

  searchUsers(): void {
    console.log(`🔍 Searching users: "${this.searchTerm}"`);
    this.currentPage.set(1);
    this.loadUsers();
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
      this.loadUsers();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  nextPage(): void {
    this.goToPage(this.currentPage() + 1);
  }

  previousPage(): void {
    this.goToPage(this.currentPage() - 1);
  }

  getPageNumbers(): number[] {
    const total = this.totalPages();
    const current = this.currentPage();
    const pages: number[] = [];

    if (total > 0) pages.push(1);
    for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) {
      if (!pages.includes(i)) pages.push(i);
    }
    if (total > 1 && !pages.includes(total)) pages.push(total);

    return pages;
  }

  editUser(userId: string): void {
    alert(`Edit user: ${userId} (To be implemented)`);
  }

  deleteUser(userId: string): void {
    if (confirm('Are you sure you want to delete this user?')) {
      this.adminService.deleteUser(userId).subscribe({
        next: () => {
          this.loadUsers();
          console.log('✅ User deleted successfully');
        },
        error: (error: any) => console.error('❌ Error deleting user:', error)
      });
    }
  }

  openAddUserModal(): void {
    alert('Add User modal (To be implemented)');
  }

  getUserTypeBadgeClass(userType: string): string {
    const classes: Record<string, string> = {
      admin: 'bg-rose-100 text-rose-700',
      vendor: 'bg-blue-100 text-blue-700',
      customer: 'bg-emerald-100 text-emerald-700'
    };
    return classes[userType] || 'bg-slate-100 text-slate-700';
  }

  getVerifiedCount(): number {
    return this.users().filter((user) => user.isVerified).length;
  }

  getUserTypeCount(userType: string): number {
    return this.users().filter((user) => user.userType === userType).length;
  }
}
