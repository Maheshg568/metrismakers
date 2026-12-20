import {
  mockEmailService,
  mockMediaService,
  mockNotificationRepository,
  mockOrderRepository,
  mockPaymentService,
  mockProductRepository,
  mockReviewRepository,
  mockSettingsRepository,
  resetAllDemoData,
} from './mock/repositories';

export const productRepository = mockProductRepository;
export const orderRepository = mockOrderRepository;
export const reviewRepository = mockReviewRepository;
export const settingsRepository = mockSettingsRepository;
export const notificationRepository = mockNotificationRepository;
export const paymentService = mockPaymentService;
export const emailService = mockEmailService;
export const mediaService = mockMediaService;
export { resetAllDemoData };
