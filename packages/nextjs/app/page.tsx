"use client";

import { useEffect, useState } from "react";
import { AlertCircle, ArrowRightLeft, Coins, History, ShieldCheck, TrendingUp, Wallet, Zap } from "lucide-react";
import type { NextPage } from "next";
import { formatEther, parseEther } from "viem";
import { useAccount } from "wagmi";
import { useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";

const Home: NextPage = () => {
  const { address } = useAccount();
  const [mounted, setMounted] = useState(false);

  // UI State
  const [leverage, setLeverage] = useState(10);
  const [margin, setMargin] = useState("0.0001");
  const [simulatedPrice, setSimulatedPrice] = useState(3500);
  const [isLong, setIsLong] = useState(true);

  useEffect(() => {
    setMounted(true);
    // Simulate price movement
    const interval = setInterval(() => {
      setSimulatedPrice(prev => prev + (Math.random() - 0.5) * 10);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Contract Reads
  const { data: owner } = useScaffoldReadContract({
    contractName: "TipJar",
    functionName: "owner",
  });

  const { data: hasPaidFee } = useScaffoldReadContract({
    contractName: "TipJar",
    functionName: "hasPaidEntryFee",
    args: [address],
  });

  const { data: position } = useScaffoldReadContract({
    contractName: "TipJar",
    functionName: "userPositions",
    args: [address],
  });

  const { data: contractBalance } = useScaffoldReadContract({
    contractName: "TipJar",
    functionName: "getContractBalance",
  });

  const { data: tradeHistory } = useScaffoldReadContract({
    contractName: "TipJar",
    functionName: "getHistory",
    args: [BigInt(10)],
  });

  // Contract Writes
  const { writeContractAsync: writeTipJar } = useScaffoldWriteContract({
    contractName: "TipJar",
  });

  const handlePayEntryFee = async () => {
    try {
      await writeTipJar({
        functionName: "payEntryFee",
        value: parseEther("0.01"),
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenPosition = async () => {
    try {
      await writeTipJar({
        functionName: "openPosition",
        args: [BigInt(Math.floor(simulatedPrice)), BigInt(leverage), isLong],
        value: parseEther(margin),
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleClosePosition = async () => {
    try {
      await writeTipJar({
        functionName: "closePosition",
        args: [BigInt(Math.floor(simulatedPrice))],
      });
    } catch (e) {
      console.error(e);
    }
  };

  if (!mounted) return null;

  const isAdmin = address?.toLowerCase() === owner?.toLowerCase();
  const isOpen = position?.[5]; // isOpen is at index 5

  return (
    <div className="flex flex-col items-center py-10 px-4 min-h-screen bg-base-200">
      <div className="max-w-4xl w-full space-y-8">
        {/* Header Section */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-black text-primary tracking-tight">
            TIPJAR <span className="text-secondary">PRO</span>
          </h1>
          <p className="text-base-content/70 font-medium">실습 과제: 레버리지 거래 확장 기능이 포함된 TipJar</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Status Cards */}
          <div className="stats shadow bg-base-100 col-span-1 md:col-span-3">
            <div className="stat">
              <div className="stat-figure text-primary">
                <Wallet className="w-8 h-8" />
              </div>
              <div className="stat-title">컨트랙트 총 유동성</div>
              <div className="stat-value text-primary">{contractBalance ? formatEther(contractBalance) : "0"} ETH</div>
              <div className="stat-desc">입장료 및 청산금 누적</div>
            </div>

            <div className="stat">
              <div className="stat-figure text-secondary">
                <TrendingUp className="w-8 h-8" />
              </div>
              <div className="stat-title">현재 시뮬레이션 시세</div>
              <div className="stat-value text-secondary">${simulatedPrice.toFixed(2)}</div>
              <div className="stat-desc font-mono">Mock Price Engine</div>
            </div>

            <div className="stat">
              <div className="stat-figure text-accent">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <div className="stat-title">입장 상태</div>
              <div className="stat-value text-accent">{hasPaidFee ? "정회원" : "미가입"}</div>
              <div className="stat-desc">{hasPaidFee ? "거래 가능" : "입장료(0.01 ETH) 필요"}</div>
            </div>
          </div>

          {/* Left Panel: Trading Controls */}
          <div className="card bg-base-100 shadow-xl col-span-1 md:col-span-2">
            <div className="card-body">
              <h2 className="card-title border-b pb-2 flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5" /> 포지션 관리
              </h2>

              {!hasPaidFee && !isAdmin ? (
                <div className="alert alert-warning shadow-sm">
                  <AlertCircle className="w-5 h-5 text-warning-content" />
                  <span>거래를 시작하려면 먼저 입장료를 지불해야 합니다.</span>
                  <div>
                    <button className="btn btn-sm btn-outline" onClick={handlePayEntryFee}>
                      지불하기
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6 pt-2">
                  {isOpen ? (
                    <div className="bg-base-200 p-6 rounded-2xl border-2 border-primary/20 space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="badge badge-lg badge-primary font-bold">
                          {position[3] ? "LONG" : "SHORT"} {Number(position[2])}x
                        </span>
                        <span className="text-sm opacity-60">진입가: ${Number(position[1])}</span>
                      </div>
                      <div className="flex justify-between items-end">
                        <div>
                          <p className="text-xs opacity-60 uppercase font-bold mb-1">담보금</p>
                          <p className="text-xl font-mono">{formatEther(position[0])} ETH</p>
                        </div>
                        <button className="btn btn-error btn-lg px-8 shadow-lg" onClick={handleClosePosition}>
                          포지션 종료
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      <div className="form-control w-full">
                        <label className="label">
                          <span className="label-text font-bold">레버리지 선택 ({leverage}x)</span>
                        </label>
                        <input
                          type="range"
                          min="1"
                          max="100"
                          value={leverage}
                          className="range range-primary"
                          onChange={e => setLeverage(Number(e.target.value))}
                        />
                      </div>

                      <div className="flex gap-4">
                        <div className="form-control flex-1">
                          <label className="label">
                            <span className="label-text font-bold">담보금 (ETH)</span>
                          </label>
                          <input
                            type="text"
                            value={margin}
                            onChange={e => setMargin(e.target.value)}
                            className="input input-bordered w-full font-mono"
                          />
                        </div>
                        <div className="form-control w-32">
                          <label className="label">
                            <span className="label-text font-bold">방향</span>
                          </label>
                          <div className="flex items-center gap-2 h-12">
                            <button
                              className={`btn btn-sm flex-1 ${isLong ? "btn-success" : "btn-ghost"}`}
                              onClick={() => setIsLong(true)}
                            >
                              Long
                            </button>
                            <button
                              className={`btn btn-sm flex-1 ${!isLong ? "btn-error" : "btn-ghost"}`}
                              onClick={() => setIsLong(false)}
                            >
                              Short
                            </button>
                          </div>
                        </div>
                      </div>

                      <button className="btn btn-primary btn-lg w-full mt-4 shadow-xl" onClick={handleOpenPosition}>
                        <Zap className="w-5 h-5" /> 포지션 오픈하기
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Info & History */}
          <div className="space-y-6">
            <div className="card bg-base-100 shadow-xl">
              <div className="card-body p-5">
                <h2 className="card-title text-sm opacity-60 uppercase tracking-widest flex items-center gap-2">
                  <History className="w-4 h-4" /> 최근 거래 기록
                </h2>
                <div className="space-y-3 mt-2 overflow-y-auto max-h-[300px]">
                  {tradeHistory && tradeHistory.length > 0 ? (
                    tradeHistory.map((h, i) => (
                      <div key={i} className="flex justify-between items-center text-xs p-2 bg-base-200 rounded-lg">
                        <div className="flex flex-col">
                          <span className={h.isProfit ? "text-success font-bold" : "text-error font-bold"}>
                            {h.isProfit ? "+" : "-"}
                            {formatEther(h.pnl)} ETH
                          </span>
                          <span className="opacity-60">
                            {h.isLong ? "Long" : "Short"} {Number(h.leverage)}x
                          </span>
                        </div>
                        <div className="text-right flex flex-col">
                          <span>${Number(h.exitPrice)}</span>
                          <span className="opacity-40">
                            {new Date(Number(h.timestamp) * 1000).toLocaleTimeString()}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-center py-4 opacity-40 text-sm">기록이 없습니다.</p>
                  )}
                </div>
              </div>
            </div>

            {isAdmin && (
              <div className="card bg-warning/10 border border-warning/20 shadow-xl">
                <div className="card-body p-5">
                  <h2 className="card-title text-sm text-warning uppercase tracking-widest flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4" /> 오너 전용
                  </h2>
                  <button
                    className="btn btn-warning btn-sm w-full"
                    onClick={() => writeTipJar({ functionName: "withdrawTips" })}
                  >
                    수익금 회수
                  </button>
                  <p className="text-[10px] opacity-60 mt-1">모든 잔액을 지갑으로 전송합니다.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <footer className="mt-20 text-center opacity-40 text-xs flex flex-col items-center gap-2">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1">
            <Coins className="w-3 h-3" /> Sepolia Testnet
          </div>
          <div>Hardhat + Scaffold-ETH 2</div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
