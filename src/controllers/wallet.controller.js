import { walletService } from "../services/wallet.service.js";
import { ApiResponse } from "../utils/ApiResponse.js";

class WalletController {
  getWallet = async (req, res, next) => {
    try {
      const data = await walletService.getWalletOverview(req.user.id);
      return new ApiResponse(200, data, "Wallet fetched successfully").send(res);
    } catch (error) {
      next(error);
    }
  };
}

export const walletController = new WalletController();
