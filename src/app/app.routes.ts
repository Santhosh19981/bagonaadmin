// Menu Category implementation
import { Routes } from '@angular/router';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { CheffsComponent } from './components/cheffs/cheffs.component';
import { LoginComponent } from './components/login/login.component';
import { OrdersComponent } from './components/orders/orders.component';
import { PaymentHistoryComponent } from './components/payment-history/payment-history.component';
import { UsersComponent } from './components/users/users.component';
import { VendorsComponent } from './components/vendors/vendors.component';
import { AuthGuard } from './auth.guard';
import { EventsComponent } from './components/events/events.component';
import { ServicesComponent } from './components/services/services.component';
import { ServiceItemsComponent } from './components/service-items/service-items.component';
import { MenuItemsComponent } from './components/menu-items/menu-items.component';
import { MenuCategoryComponent } from './components/menu-category/menu-category.component';
import { ApprovalsComponent } from './components/approvals/approvals.component';
import { MenuSubcategoryComponent } from './components/menu-subcategory/menu-subcategory.component';
import { MyServicesComponent } from './components/my-services/my-services.component';
import { ProfileManagementComponent } from './components/profile-management/profile-management.component';
import { BannerManagementComponent } from './components/banner-management/banner-management.component';
import { HeroBannersComponent } from './components/hero-banners/hero-banners.component';
import { ReviewManagementComponent } from './components/review-management/review-management.component';
import { OfferManagementComponent } from './components/offer-management/offer-management.component';
import { AccountsComponent } from './components/accounts/accounts.component';
import { DiscountManagementComponent } from './components/discount-management/discount-management.component';
import { MealPlansComponent } from './components/meal-plans/meal-plans.component';
import { ChefMenuComponent } from './components/chef-menu/chef-menu.component';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full', },
  { path: 'events', component: EventsComponent, canActivate: [AuthGuard] },
  { path: 'services', component: ServicesComponent, canActivate: [AuthGuard] },
  { path: 'menu-categories', component: MenuCategoryComponent, canActivate: [AuthGuard] },
  { path: 'menu-subcategories', component: MenuSubcategoryComponent, canActivate: [AuthGuard] },
  { path: 'menu-items', component: MenuItemsComponent, canActivate: [AuthGuard] },
  { path: 'meal-plans', component: MealPlansComponent, canActivate: [AuthGuard] },
  { path: 'service-items', component: ServiceItemsComponent, canActivate: [AuthGuard] },
  { path: 'dashboard', component: DashboardComponent, canActivate: [AuthGuard] },
  { path: 'cheffs', component: CheffsComponent, canActivate: [AuthGuard] },
  { path: 'login', component: LoginComponent },
  { path: 'orders', component: OrdersComponent, canActivate: [AuthGuard] },
  { path: 'payment-history', component: PaymentHistoryComponent, canActivate: [AuthGuard] },
  { path: 'users', component: UsersComponent, canActivate: [AuthGuard] },
  { path: 'vendors', component: VendorsComponent, canActivate: [AuthGuard] },
  { path: 'approvals', component: ApprovalsComponent, canActivate: [AuthGuard] },
  { path: 'my-services', component: MyServicesComponent, canActivate: [AuthGuard] },
  { path: 'profile-management', component: ProfileManagementComponent, canActivate: [AuthGuard] },
  { path: 'banner-management', component: BannerManagementComponent, canActivate: [AuthGuard] },
  { path: 'hero-banners', component: HeroBannersComponent, canActivate: [AuthGuard] },
  { path: 'review-management', component: ReviewManagementComponent, canActivate: [AuthGuard] },
  { path: 'offer-management', component: OfferManagementComponent, canActivate: [AuthGuard] },
  { path: 'accounts', component: AccountsComponent, canActivate: [AuthGuard] },
  { path: 'discount-management', component: DiscountManagementComponent, canActivate: [AuthGuard] },
  { path: 'chef-menu', component: ChefMenuComponent, canActivate: [AuthGuard] },
  // Loaded on demand to keep the initial bundle under its size budget
  {
    path: 'subscription-plans', canActivate: [AuthGuard],
    loadComponent: () => import('./components/subscription-plans/subscription-plans.component').then(m => m.SubscriptionPlansComponent)
  },
  {
    path: 'my-subscription', canActivate: [AuthGuard],
    loadComponent: () => import('./components/my-subscription/my-subscription.component').then(m => m.MySubscriptionComponent)
  },


];
