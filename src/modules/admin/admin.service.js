import { userCollection } from "./admin.model.js";
import { packageCollection } from "../package/package.model.js";
import { bookingCollection } from "../bookings/booking.model.js";
import {
  getTotalRevenue as getTotalRevenueAnalytics,
  getMonthlyRevenue as getMonthlyRevenueAnalytics,
  getBookingStatusDistribution as getBookingStatusDistributionAnalytics,
  getPopularPackages as getPopularPackagesAnalytics,
  getManagerBookingStatistics as getManagerBookingStatisticsAnalytics,
  getCompletedAwaitingPaymentBookings as getCompletedAwaitingPaymentBookingsAnalytics,
} from "../analytics/analytics.service.js";
export const updateUserRole = async (userId, role) => {
  const result = await userCollection().updateOne(
    { _id: userId },
    {
      $set: {
        role,
        updatedAt: new Date(),
      },
    }
  );

  return result;
};

export const getAllUsers = async () => {
  const result = await userCollection()
    .find(
      {},
      {
        projection: {
          name: 1,
          email: 1,
          role: 1,
          image: 1,
          createdAt: 1,
        },
      }
    )
    .toArray();

  return result;
};
export const getTotalUsers = async () => {
  const result = await userCollection().countDocuments({
       role:"Customer",
  });

  return result;
};

export const getTotalCustomers = getTotalUsers;

export const getTotalManagers = async () => {
  const result = await userCollection().countDocuments({
    role: "CateringManager",
  });

  return result;
};

export const getTotalPackages = async () => {
  const result = await packageCollection().countDocuments();

  return result;
};

export const getTotalBookings = async () => {
  const result = await bookingCollection().countDocuments();

  return result;
};


export const getTotalRevenue = async () => {
  return await getTotalRevenueAnalytics();
};

export const getAdminStatistics = async () => {
  const [
    totalUsers,
    totalCustomers,
    totalManagers,
    totalPackages,
    totalBookings,
    totalRevenue,
     totalCompletedEvents,
  ] = await Promise.all([
    getTotalUsers(),
    getTotalCustomers(),
    getTotalManagers(),
    getTotalPackages(),
    getTotalBookings(),
    getTotalRevenue(),
      getTotalCompletedEvents(),
  ]);

  return {
    totalUsers,
    totalCustomers,
    totalManagers,
    totalPackages,
    totalBookings,
    totalRevenue,
     totalCompletedEvents,
  };
};
export const getTotalCompletedEvents = async () => {
  return await bookingCollection().countDocuments({
    bookingStatus: "Completed",
  });
};

export const getAllManagers = async () => {
  const result = await userCollection()
    .find(
      {
        role: "CateringManager",
      },
      {
        projection: {
          name: 1,
          email: 1,
          image: 1,
          role: 1,
          createdAt: 1,
        },
      }
    )
    .toArray();

  return result;
};

export const updateManagerStatus = async (managerId, isActive) => {
  const result = await userCollection().updateOne(
    {
      _id: managerId,
      role: "CateringManager",
    },
    {
      $set: {
        isActive,
        updatedAt: new Date(),
      },
    }
  );

  return result;
};
export const getManagerPackages = async (managerId) => {
  const result = await packageCollection()
    .find({
      managerId,
    })
    .toArray();

  return result;
};
export const getManagerBookings = async (managerId) => {
  const result = await bookingCollection()
    .find({
      managerId,
    })
    .toArray();

  return result;
};
export const searchCustomers = async (searchTerm = "") => {
  const query = {
    role: "Customer",
  };

  const trimmedSearch =
    typeof searchTerm === "string" ? searchTerm.trim().slice(0, 100) : "";

  if (trimmedSearch) {
    const escapedSearch = trimmedSearch.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );
    const searchRegex = new RegExp(escapedSearch, "i");

    query.$or = [
      { name: searchRegex },
      { email: searchRegex },
    ];
  }

  const result = await userCollection()
    .find(query, {
      projection: {
        name: 1,
        email: 1,
        image: 1,
        role: 1,
        createdAt: 1,
      },
    })
    .toArray();

  return result;
};
export const getCustomerDetails = async (customerId) => {
  const result = await userCollection().findOne(
    {
      _id: customerId,
      role: "Customer",
    },
    {
      projection: {
        name: 1,
        email: 1,
        image: 1,
        role: 1,
        createdAt: 1,
      },
    }
  );

  return result;
};

export const getMonthlyRevenue = async () => {
  return await getMonthlyRevenueAnalytics();
};

export const getBookingStatusDistribution = async () => {
  return await getBookingStatusDistributionAnalytics();
};

export const getPopularPackages = async () => {
  return await getPopularPackagesAnalytics();
};

export const getManagerBookingStatistics = async () => {
  return await getManagerBookingStatisticsAnalytics();
};

export const getCompletedAwaitingPaymentBookings = async () => {
  return await getCompletedAwaitingPaymentBookingsAnalytics();
};