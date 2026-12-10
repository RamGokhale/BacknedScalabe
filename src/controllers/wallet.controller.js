import { walletService } from "../services/wallet.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const walletController = {
  getWallet: asyncHandler(async (req, res) => {
    const data = await walletService.getWalletOverview(req.user.id);
    return new ApiResponse(200, data, "Wallet fetched successfully").send(res);
  })
};
