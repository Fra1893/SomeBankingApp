import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { routes } from './app.routes';
import { BankService } from './core/services/bank.services';
import { DashboardComponent } from './dashboard';
import { AdminComponent } from './admin';

describe('Banking routes', () => {
  let bank: jasmine.SpyObj<BankService>;

  beforeEach(() => {
    bank = jasmine.createSpyObj('BankService', [
      'getMyBalances', 'getLogs', 'getUsers', 'createUser', 'issueCard', 'transferIban',
    ]);
    bank.getMyBalances.and.returnValue(of({ cash: '150.00', cards: '50.00' }));
    bank.getLogs.and.returnValue(of([]));
    bank.getUsers.and.returnValue(of([
      { id: 1, full_name: 'Alice', email: 'alice@example.com', ibans: ['ALICE'] },
    ]));
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: BankService, useValue: bank }],
    });
  });

  it('shows personal balances on the dashboard and refreshes after a transfer', async () => {
    const harness = await RouterTestingHarness.create();
    const dashboard = await harness.navigateByUrl('/dashboard', DashboardComponent);
    expect(dashboard.cashPercentage).toBe(75);
    expect(harness.routeNativeElement?.textContent).toContain('150.00');
    expect(harness.routeNativeElement?.textContent).toContain('50.00');
    expect(harness.routeNativeElement?.querySelector('[role="img"]')?.getAttribute('aria-label'))
      .toContain('cash 150.00, cards 50.00');

    bank.transferIban.and.returnValue(of({}));
    dashboard.transferForm.setValue({
      sender_iban: 'ALICE', receiver_iban: 'BOB', amount: 10, description: 'Transfer',
    });
    dashboard.transferIban();
    expect(bank.getMyBalances).toHaveBeenCalledTimes(2);
    expect(bank.getLogs).toHaveBeenCalledTimes(2);
  });

  it('shows an explicit message when balances cannot be loaded', async () => {
    bank.getMyBalances.and.returnValue(throwError(() => new Error('offline')));
    const harness = await RouterTestingHarness.create();
    const dashboard = await harness.navigateByUrl('/dashboard', DashboardComponent);
    harness.detectChanges();
    expect(dashboard.balances).toBeNull();
    expect(harness.routeNativeElement?.textContent).toContain('Request failed');
  });

  it('shows customers and issues cards on the admin route', async () => {
    const harness = await RouterTestingHarness.create();
    const admin = await harness.navigateByUrl('/admin', AdminComponent);
    expect(harness.routeNativeElement?.textContent).toContain('alice@example.com');
    bank.issueCard.and.returnValue(of({
      id: 2, card_number: '4000000000000000', expiry_month: 12,
      expiry_year: 2030, balance: 0, is_active: 'ACTIVE',
    }));
    admin.cardForm.setValue({ user_id: '1' });
    admin.issueCard();
    expect(bank.issueCard).toHaveBeenCalledWith({ user_id: 1 });
    expect(admin.feedback).toContain('Card issued');
  });
});
