import { HardhatRuntimeEnvironment } from "hardhat/types";
import { DeployFunction } from "hardhat-deploy/types";

const deployTipJar: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  await deploy("TipJar", {
    from: deployer,
    args: [], // 생성자 인자 없음
    log: true,
    autoMine: true,
  });
};
export default deployTipJar;
deployTipJar.tags = ["TipJar"];
