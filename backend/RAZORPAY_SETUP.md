# Razorpay Test Mode Setup

1. In the Razorpay Dashboard, switch to **Test Mode** and create API keys.
2. In IntelliJ, open **Run → Edit Configurations → BmsApplication**.
3. Add these environment variables, keeping the existing MySQL and email variables:

   ```text
   RAZORPAY_KEY_ID=rzp_test_your_key_id;RAZORPAY_KEY_SECRET=your_test_secret
   ```

4. Apply the configuration and restart the Spring Boot backend.
5. Sign in to Tixify, open a movie, select a show and seats, then choose **Proceed to Pay**. Use Razorpay's Test Mode payment details in its checkout simulator.

The secret is read only by Spring Boot and is not sent to the browser. The server calculates the amount from the show price in MySQL, temporarily holds the seats, verifies Razorpay's signature and captured payment, then confirms the booking. Test Mode simulates payments; do not use live keys with this setup.

Payment routes:

- `POST /api/payment/create-order` — takes `userId`, `showId`, and `selectedSeats`.
- `POST /api/payment/verify` — verifies the Razorpay callback and confirms the booking.
- `POST /api/payment/failure` — records failure only after checking the payment with Razorpay.

An unpaid seat hold expires after 10 minutes. If checkout is closed or fails, retry the same checkout while the hold is active.
