import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { ReviewManagementTab } from "./ReviewManagementTab";

const mockGetByRestaurantId = jest.fn();
const mockGetReplies = jest.fn();
const mockCreateReply = jest.fn();
const mockDeleteReply = jest.fn();

jest.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: { id: "user-1" } }),
}));

jest.mock("sonner", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock("@/api/reviews", () => ({
  reviewsApi: {
    getByRestaurantId: (...args: any[]) => mockGetByRestaurantId(...args),
    getRepliesByRestaurantId: (...args: any[]) => mockGetReplies(...args),
    createReply: (...args: any[]) => mockCreateReply(...args),
    deleteReply: (...args: any[]) => mockDeleteReply(...args),
  },
}));

const reviewData = [
  {
    id: "review-1",
    restaurant_id: "r-1",
    user_id: "author-1",
    rating: 4,
    title: "Great meal",
    content: "Loved the pasta.",
    created_at: "2026-08-01T12:00:00Z",
    updated_at: "2026-08-01T12:00:00Z",
    helpful_count: 0,
    is_verified: true,
    user: { first_name: "Ada", last_name: "Lovelace" },
  },
];

beforeEach(() => {
  jest.clearAllMocks();
  mockGetByRestaurantId.mockResolvedValue(reviewData);
  mockGetReplies.mockResolvedValue([]);
  mockCreateReply.mockResolvedValue(true);
  mockDeleteReply.mockResolvedValue(true);
});

describe("ReviewManagementTab", () => {
  it("renders reviews for the selected restaurant", async () => {
    render(<ReviewManagementTab restaurantId="r-1" restaurantName="Test Bistro" />);

    expect(await screen.findByText(/Loved the pasta/i)).toBeInTheDocument();
    expect(screen.getByText(/Ada Lovelace/)).toBeInTheDocument();
    expect(mockGetByRestaurantId).toHaveBeenCalledWith("r-1");
    expect(mockGetReplies).toHaveBeenCalledWith("r-1");
  });

  it("uploads the owner reply to the API on submit", async () => {
    const user = userEvent.setup();
    render(<ReviewManagementTab restaurantId="r-1" restaurantName="Test Bistro" />);

    const textarea = (await screen.findByPlaceholderText(/Reply publicly/i)) as HTMLTextAreaElement;
    await user.type(textarea, "Thank you, Ada!");

    await user.click(screen.getAllByRole("button", { name: /Publish reply/i })[0]);

    await waitFor(() => {
      expect(mockCreateReply).toHaveBeenCalledWith({
        review_id: "review-1",
        restaurant_id: "r-1",
        user_id: "user-1",
        body: "Thank you, Ada!",
      });
    });
  });

  it("blocks publishing an empty reply", async () => {
    const user = userEvent.setup();
    render(<ReviewManagementTab restaurantId="r-1" restaurantName="Test Bistro" />);

    await screen.findByPlaceholderText(/Reply publicly/i);
    await user.click(screen.getAllByRole("button", { name: /Publish reply/i })[0]);

    expect(mockCreateReply).not.toHaveBeenCalled();
  });
});