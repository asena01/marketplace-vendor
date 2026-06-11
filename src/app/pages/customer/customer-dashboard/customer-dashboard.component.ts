import { Component, OnDestroy, OnInit, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { CustomerService } from '../../../services/customer.service';
import { AuthService } from '../../../services/auth.service';
import { CustomerDashboardService } from '../../../services/customer-dashboard.service';
import { CustomerSidenavComponent } from '../../../layout/customer-sidenav/customer-sidenav.component';
import { CustomerHeadernavComponent } from '../../../layout/customer-headernav/customer-headernav.component';

@Component({
  selector: 'app-customer-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    FormsModule,
    RouterModule,
    CustomerSidenavComponent,
    CustomerHeadernavComponent
  ],
  template: `
    <div class="min-h-screen bg-slate-50 flex h-screen overflow-hidden">
      <!-- Desktop Sidebar -->
      <app-customer-sidenav
        class="hidden md:block"
        [sidenavItems]="dashboardService.sidenavItems()"
        (logout)="logout()"
      ></app-customer-sidenav>

      <!-- Main Content -->
      <div class="flex-1 flex flex-col min-w-0 overflow-hidden">
        <!-- Unified Header Nav -->
        <app-customer-headernav
          (toggleMenu)="toggleMobileMenu()"
        ></app-customer-headernav>

        <main class="flex-1 overflow-y-auto relative">
          <div class="p-4 md:p-8 max-w-7xl mx-auto">
            <!-- Router Outlet for Dashboard Pages -->
            <router-outlet></router-outlet>
          </div>
        </main>
      </div>

      <!-- Mobile Sidebar Overlay -->
      @if (isMobileMenuOpen()) {
        <div
          class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 md:hidden animate-in fade-in duration-300"
          (click)="toggleMobileMenu()"
        ></div>

        <aside class="fixed top-0 left-0 w-72 h-full bg-slate-900 z-50 md:hidden overflow-y-auto shadow-2xl animate-in slide-in-from-left duration-300">
          <app-customer-sidenav
            [sidenavItems]="dashboardService.sidenavItems()"
            (logout)="logout()"
          ></app-customer-sidenav>
        </aside>
      }
    </div>
  `,
  styles: [`
    mat-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    :host {
      display: block;
      height: 100vh;
      overflow: hidden;
    }
  `]
})
export class CustomerDashboardComponent implements OnInit, OnDestroy {
  isMobileMenuOpen = signal<boolean>(false);

  constructor(
    public authService: AuthService,
    public dashboardService: CustomerDashboardService,
    private router: Router
  ) {}

  ngOnInit(): void {
    if (!this.authService.isCustomer()) {
      this.router.navigate(['/']);
      return;
    }
    this.dashboardService.refreshBadges();
  }

  ngOnDestroy(): void {
    this.dashboardService.cleanup();
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.set(!this.isMobileMenuOpen());
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }

  goBack(): void {
    this.router.navigate(['/']);
  }

  goHome(): void {
    this.router.navigate(['/']);
  }
}
