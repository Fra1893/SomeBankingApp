import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BalanceSummary, TransactionLog } from './core/models/bank.models';
import { BankService } from './core/services/bank.services';
import { errorMessage } from './core/error-message';

@Component({
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './dashboard.html',
})
export class DashboardComponent implements OnInit {
  private fb = inject(FormBuilder);
  private bank = inject(BankService);
  balances: BalanceSummary | null = null;
  balanceLoading = true;
  balanceError = '';
  logs: TransactionLog[] = [];
  logsLoading = true;
  logsError = '';
  feedback = '';
  feedbackError = false;
  transferForm = this.fb.nonNullable.group({
    sender_iban: ['', Validators.required],
    receiver_iban: ['', Validators.required],
    amount: [0, [Validators.required, Validators.min(0.01)]],
    description: ['IBAN Transfer'],
  });
  rechargeForm = this.fb.nonNullable.group({
    card_number: ['', Validators.required],
    source_iban: ['', Validators.required],
    amount: [0, [Validators.required, Validators.min(0.01)]],
  });
  paymentForm = this.fb.nonNullable.group({
    card_number: ['', Validators.required],
    cvv: ['', Validators.required],
    expiry_month: [0, [Validators.required, Validators.min(1), Validators.max(12)]],
    expiry_year: [0, [Validators.required, Validators.min(1)]],
    merchant_name: ['', Validators.required],
    amount: [0, [Validators.required, Validators.min(0.01)]],
  });

  get total(): number {
    return this.balances ? Number(this.balances.cash) + Number(this.balances.cards) : 0;
  }

  get cashPercentage(): number {
    return this.balances && this.total > 0 ? (Number(this.balances.cash) / this.total) * 100 : 0;
  }

  ngOnInit() {
    this.refresh();
  }

  refresh() {
    this.balanceLoading = true;
    this.balanceError = '';
    this.bank.getMyBalances().subscribe({
      next: (balances) => { this.balances = balances; this.balanceLoading = false; },
      error: (error: unknown) => {
        this.balances = null;
        this.balanceError = errorMessage(error);
        this.balanceLoading = false;
      },
    });
    this.logsLoading = true;
    this.logsError = '';
    this.bank.getLogs().subscribe({
      next: (logs) => { this.logs = logs; this.logsLoading = false; },
      error: (error: unknown) => { this.logsError = errorMessage(error); this.logsLoading = false; },
    });
  }

  private success(message: string) {
    this.feedbackError = false;
    this.feedback = message;
    this.refresh();
  }

  private fail(error: unknown) {
    this.feedbackError = true;
    this.feedback = errorMessage(error);
  }

  transferIban() {
    if (this.transferForm.invalid) return;
    this.bank.transferIban(this.transferForm.getRawValue()).subscribe({
      next: () => { this.transferForm.reset(); this.success('Transfer completed successfully.'); },
      error: (error: unknown) => this.fail(error),
    });
  }

  rechargeCard() {
    if (this.rechargeForm.invalid) return;
    this.bank.rechargeCard(this.rechargeForm.getRawValue()).subscribe({
      next: () => { this.rechargeForm.reset(); this.success('Card recharged successfully.'); },
      error: (error: unknown) => this.fail(error),
    });
  }

  makePayment() {
    if (this.paymentForm.invalid) return;
    this.bank.payWithCard(this.paymentForm.getRawValue()).subscribe({
      next: () => { this.paymentForm.reset(); this.success('Payment approved.'); },
      error: (error: unknown) => this.fail(error),
    });
  }
}
